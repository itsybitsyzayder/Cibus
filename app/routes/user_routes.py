import os
from werkzeug.utils import secure_filename
from flask import Blueprint, render_template, request, jsonify, session, current_app
from app.decorators import login_required
from app.models import FoodInventory, Category, WasteLog, User, Article, DailyTip, AIRecommendation, SystemSetting
from app.ai_service import generate_ai_insights
from app import db
from datetime import datetime, timedelta
from sqlalchemy import func, extract
from sqlalchemy.orm import joinedload
from app.utils import log_audit

bp = Blueprint('user_routes', __name__)

@bp.route('/dashboard')
@login_required
def dashboard():
    user_id = session.get('user_id')
    today = datetime.now().date()
    
    total_items = FoodInventory.query.filter_by(user_id=user_id, status='Available').count()
    
    setting = SystemSetting.query.filter_by(setting_key='expiry_threshold').first()
    threshold = int(setting.setting_value) if setting and setting.setting_value.isdigit() else 7
    
    expiring_soon_count = FoodInventory.query.filter(
        FoodInventory.user_id == user_id, 
        FoodInventory.status == 'Available', 
        FoodInventory.expiry_date <= today + timedelta(days=threshold),
        FoodInventory.expiry_date >= today
    ).count()
    
    wasted = WasteLog.query.filter_by(user_id=user_id, action='Wasted').with_entities(func.sum(WasteLog.quantity_affected)).scalar() or 0
    consumed = WasteLog.query.filter_by(user_id=user_id, action='Consumed').with_entities(func.sum(WasteLog.quantity_affected)).scalar() or 0
    total_actioned = wasted + consumed
    waste_percentage = int((wasted / total_actioned) * 100) if total_actioned > 0 else 0
    
    seven_days_ago = today - timedelta(days=7)
    weekly_waste = db.session.query(
        func.date(WasteLog.logged_at).label('date'),
        func.sum(WasteLog.quantity_affected).label('total_waste')
    ).filter(WasteLog.user_id == user_id, WasteLog.action == 'Wasted', WasteLog.logged_at >= seven_days_ago).group_by(func.date(WasteLog.logged_at)).all()
    
    weekly_data = [0] * 7
    for log in weekly_waste:
        day_index = log.date.weekday()
        weekly_data[day_index] += int(log.total_waste)
        
    current_year = today.year
    monthly_waste = db.session.query(
        extract('month', WasteLog.logged_at).label('month'),
        func.sum(WasteLog.quantity_affected).label('total_waste')
    ).filter(WasteLog.user_id == user_id, WasteLog.action == 'Wasted', extract('year', WasteLog.logged_at) == current_year).group_by(extract('month', WasteLog.logged_at)).all()
    
    monthly_data = [0] * 12
    for log in monthly_waste:
        monthly_data[log.month - 1] += int(log.total_waste)

    daily_tip = DailyTip.query.order_by(DailyTip.created_at.desc()).first()
    
    expiring_items = FoodInventory.query.filter_by(user_id=user_id, status='Available').order_by(FoodInventory.expiry_date.asc()).limit(4).all()
    for item in expiring_items:
        item.days_left = (item.expiry_date - today).days

    chart_data = {
        'weekly': weekly_data,
        'monthly': monthly_data
    }
    
    return render_template('user/dashboard.html', 
                           total_items=total_items, 
                           expiring_soon=expiring_soon_count,
                           waste_percentage=waste_percentage,
                           daily_tip=daily_tip,
                           expiring_items=expiring_items,
                           chart_data=chart_data)

@bp.route('/analytics')
@login_required
def analytics():
    user_id = session.get('user_id')
    today = datetime.now().date()
    current_year = today.year
    
    consumed = WasteLog.query.filter_by(user_id=user_id, action='Consumed').with_entities(func.sum(WasteLog.quantity_affected)).scalar() or 0
    wasted = WasteLog.query.filter_by(user_id=user_id, action='Wasted').with_entities(func.sum(WasteLog.quantity_affected)).scalar() or 0
    
    category_waste = db.session.query(
        Category.name,
        func.sum(WasteLog.quantity_affected).label('total')
    ).join(FoodInventory, WasteLog.food_id == FoodInventory.food_id)\
     .join(Category, FoodInventory.category_id == Category.category_id)\
     .filter(WasteLog.user_id == user_id, WasteLog.action == 'Wasted')\
     .group_by(Category.name).order_by(func.sum(WasteLog.quantity_affected).desc()).all()
     
    cat_labels = [row[0] for row in category_waste]
    cat_data = [int(row[1]) for row in category_waste]
    
    most_wasted_cat = cat_labels[0] if cat_labels else "None"
    most_wasted_amt = cat_data[0] if cat_data else 0
    total_waste = sum(cat_data)
    cat_percentage = int((most_wasted_amt / total_waste) * 100) if total_waste > 0 else 0
    
    day_waste = db.session.query(
        func.dayname(WasteLog.logged_at).label('day'),
        func.sum(WasteLog.quantity_affected).label('total')
    ).filter(WasteLog.user_id == user_id, WasteLog.action == 'Wasted')\
     .group_by(func.dayname(WasteLog.logged_at)).order_by(func.sum(WasteLog.quantity_affected).desc()).first()
     
    peak_day = day_waste.day if day_waste else "None"
    
    seven_days_ago = today - timedelta(days=7)
    weekly_waste = db.session.query(
        func.date(WasteLog.logged_at).label('date'),
        func.sum(WasteLog.quantity_affected).label('total_waste')
    ).filter(WasteLog.user_id == user_id, WasteLog.action == 'Wasted', WasteLog.logged_at >= seven_days_ago).group_by(func.date(WasteLog.logged_at)).all()
    
    weekly_data = [0] * 7
    for log in weekly_waste:
        weekly_data[log.date.weekday()] += int(log.total_waste)

    monthly_waste = db.session.query(
        extract('month', WasteLog.logged_at).label('month'),
        func.sum(WasteLog.quantity_affected).label('total_waste')
    ).filter(WasteLog.user_id == user_id, WasteLog.action == 'Wasted', extract('year', WasteLog.logged_at) == current_year).group_by(extract('month', WasteLog.logged_at)).all()
    
    monthly_data = [0] * 12
    for log in monthly_waste:
        monthly_data[log.month - 1] += int(log.total_waste)

    chart_data = {
        'ratio': [int(consumed), int(wasted)],
        'category_labels': cat_labels,
        'category_data': cat_data,
        'weekly': weekly_data,
        'monthly': monthly_data 
    }
    
    return render_template('user/analytics.html', 
                           most_wasted_cat=most_wasted_cat,
                           cat_percentage=cat_percentage,
                           peak_day=peak_day,
                           saved_items=int(consumed),
                           chart_data=chart_data)

@bp.route('/food_inventory')
@login_required
def food_inventory():
    user_id = session.get('user_id')
    categories = Category.query.all()

    inventory = FoodInventory.query.options(joinedload(FoodInventory.category)).filter(
        FoodInventory.user_id == user_id,
        FoodInventory.quantity > 0,
        FoodInventory.status.in_(['Available', 'Expired'])
    ).order_by(FoodInventory.created_at.desc()).all()
    
    today = datetime.now().date()
    for item in inventory:
        days_left = (item.expiry_date - today).days
        item.days_left = days_left

    return render_template('user/food_inventory.html', inventory=inventory, categories=categories)

@bp.route('/add_food', methods=['POST'])
@login_required
def add_food():
    user_id = session.get('user_id')
    data = request.form
    try:
        purchase_date = datetime.strptime(data['purchase_date'], '%Y-%m-%d').date()
        expiry_date = datetime.strptime(data['expiry_date'], '%Y-%m-%d').date()
        
        if expiry_date < purchase_date:
            return jsonify({'success': False, 'message': 'Expiry date cannot be before the purchase date.'}), 400
        if int(data['quantity']) <= 0:
            return jsonify({'success': False, 'message': 'Quantity must be at least 1.'}), 400

        filename = 'foodsample.jpg'
        if 'image' in request.files:
            file = request.files['image']
            if file.filename != '':
                filename = secure_filename(file.filename)
                upload_dir = os.path.join(current_app.root_path, 'static', 'uploads', 'foods')
                os.makedirs(upload_dir, exist_ok=True)
                file.save(os.path.join(upload_dir, filename))

        new_food = FoodInventory(
            user_id=user_id, category_id=data['category_id'], name=data['name'],
            weight_unit=data['weight_unit'], quantity=data['quantity'],
            purchase_date=purchase_date, expiry_date=expiry_date,
            image_file=filename, status='Available'
        )
        db.session.add(new_food)
        db.session.commit()
        log_audit(user_id, f"Added food item: {new_food.name}")
        return jsonify({'success': True, 'message': 'Food added successfully!'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Invalid data submitted. Error: {e}'}), 500

@bp.route('/update_food/<int:food_id>', methods=['POST'])
@login_required
def update_food(food_id):
    food = FoodInventory.query.filter_by(food_id=food_id, user_id=session.get('user_id')).first()
    if not food:
        return jsonify({'success': False, 'message': 'Food not found.'}), 404
    
    data = request.form
    try:
        purchase_date = datetime.strptime(data['purchase_date'], '%Y-%m-%d').date()
        expiry_date = datetime.strptime(data['expiry_date'], '%Y-%m-%d').date()
        
        food.name = data['name']
        food.category_id = data['category_id']
        food.weight_unit = data['weight_unit']
        food.quantity = int(data['quantity'])
        food.purchase_date = purchase_date
        food.expiry_date = expiry_date
        
        if 'image' in request.files:
            file = request.files['image']
            if file.filename != '':
                filename = secure_filename(file.filename)
                upload_dir = os.path.join(current_app.root_path, 'static', 'uploads', 'foods')
                os.makedirs(upload_dir, exist_ok=True)
                file.save(os.path.join(upload_dir, filename))
                food.image_file = filename
                
        db.session.commit()
        log_audit(session.get('user_id'), f"Updated food item: {food.name}")
        return jsonify({'success': True, 'message': 'Food updated successfully!'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@bp.route('/delete_food/<int:food_id>', methods=['DELETE'])
@login_required
def delete_food(food_id):
    food = FoodInventory.query.filter_by(food_id=food_id, user_id=session.get('user_id')).first()
    if not food:
        return jsonify({'success': False, 'message': 'Food not found.'}), 404
    name = food.name
    db.session.delete(food)
    db.session.commit()
    log_audit(session.get('user_id'), f"Deleted food item: {name}")
    return jsonify({'success': True, 'message': 'Food deleted successfully!'})

@bp.route('/log_action/<int:food_id>', methods=['POST'])
@login_required
def log_action(food_id):
    data = request.get_json()
    action_type = data.get('action')
    quantity_to_log = int(data.get('quantity', 1))
    
    food = FoodInventory.query.filter_by(food_id=food_id, user_id=session.get('user_id')).first()
    
    if not food:
        return jsonify({'success': False, 'message': 'Food item not found.'}), 404
        
    if quantity_to_log > food.quantity or quantity_to_log <= 0:
        return jsonify({'success': False, 'message': 'Invalid quantity selected.'}), 400
        
    food.quantity -= quantity_to_log
    if food.quantity == 0:
        food.status = action_type
    
    new_log = WasteLog(
        user_id=session.get('user_id'),
        food_id=food.food_id,
        action=action_type,
        quantity_affected=quantity_to_log
    )
    
    db.session.add(new_log)
    db.session.commit()
    log_audit(session.get('user_id'), f"Logged {quantity_to_log} of {food.name} as {action_type}")
    return jsonify({'success': True, 'message': f'Successfully logged {quantity_to_log} item(s) as {action_type}!'})

@bp.route('/waste_logs')
@login_required
def waste_logs():
    user_id = session.get('user_id')
    logs = db.session.query(WasteLog, FoodInventory).join(
        FoodInventory, WasteLog.food_id == FoodInventory.food_id
    ).filter(WasteLog.user_id == user_id).order_by(WasteLog.logged_at.desc()).all()
    
    display_logs = []
    for log, food in logs:
        weight_val = 1.0
        weight_unit_str = ""
        try:
            parts = food.weight_unit.split(' ', 1)
            if len(parts) == 2:
                weight_val = float(parts[0])
                weight_unit_str = parts[1]
            else:
                weight_unit_str = food.weight_unit
        except ValueError:
            weight_unit_str = food.weight_unit
            
        logged_weight = log.quantity_affected * weight_val
        left_weight = food.quantity * weight_val
        
        logged_weight_str = f"{int(logged_weight)}" if logged_weight.is_integer() else f"{logged_weight:.2f}"
        left_weight_str = f"{int(left_weight)}" if left_weight.is_integer() else f"{left_weight:.2f}"

        display_logs.append({
            'food_name': food.name,
            'category': food.category.name if food.category else 'N/A',
            'action': log.action,
            'logged_at': log.logged_at,
            'qty_logged': log.quantity_affected,
            'weight_logged': f"{logged_weight_str} {weight_unit_str}",
            'qty_left': food.quantity,
            'weight_left': f"{left_weight_str} {weight_unit_str}"
        })
        
    return render_template('user/waste_logs.html', logs=display_logs)

@bp.route('/expiry_tracker')
@login_required
def expiry_tracker():
    user_id = session.get('user_id')
    today = datetime.now().date()
    
    setting = SystemSetting.query.filter_by(setting_key='expiry_threshold').first()
    threshold = int(setting.setting_value) if setting and setting.setting_value.isdigit() else 7
    
    inventory = FoodInventory.query.filter_by(user_id=user_id).all()
    
    expiring_soon = []
    expired_items = []
    
    for item in inventory:
        if item.status in ['Consumed', 'Wasted'] or item.quantity == 0:
            continue
            
        days_left = (item.expiry_date - today).days
        item.days_left = days_left
        
        if days_left < 0:
            if item.status != 'Expired':
                item.status = 'Expired'
                db.session.commit()
            expired_items.append(item)
        elif days_left <= threshold:
            expiring_soon.append(item)
            
    expiring_soon.sort(key=lambda x: x.days_left)
    expired_items.sort(key=lambda x: x.days_left, reverse=True) 

    return render_template('user/expiry_tracker.html', expiring_soon=expiring_soon, expired_items=expired_items)

@bp.route('/recommendations')
@login_required
def recommendations():
    user_id = session.get('user_id')
    today = datetime.now().date()
    
    articles = Article.query.filter_by(status='Published').order_by(Article.published_at.desc()).limit(3).all()
    
    recipes = AIRecommendation.query.filter_by(user_id=user_id, insight_type='recipe', is_dismissed=False).order_by(AIRecommendation.generated_at.desc()).limit(3).all()
    portion_controls = AIRecommendation.query.filter_by(user_id=user_id, insight_type='portion_control', is_dismissed=False).order_by(AIRecommendation.generated_at.desc()).limit(5).all()
    buying_habits = AIRecommendation.query.filter_by(user_id=user_id, insight_type='buying_habit', is_dismissed=False).order_by(AIRecommendation.generated_at.desc()).limit(5).all()
    behavioral = AIRecommendation.query.filter_by(user_id=user_id, insight_type='behavioral', is_dismissed=False).order_by(AIRecommendation.generated_at.desc()).first()
    
    setting = SystemSetting.query.filter_by(setting_key='expiry_threshold').first()
    threshold = int(setting.setting_value) if setting and setting.setting_value.isdigit() else 7
    
    expiring_items = FoodInventory.query.filter(
        FoodInventory.user_id == user_id,
        FoodInventory.quantity > 0,
        FoodInventory.status == 'Available',
        FoodInventory.expiry_date >= today,
        FoodInventory.expiry_date <= today + timedelta(days=threshold)
    ).order_by(FoodInventory.expiry_date.asc()).all()
    
    for item in expiring_items:
        item.days_left = (item.expiry_date - today).days
    
    return render_template('user/recommendations.html', 
                           articles=articles, 
                           recipes=recipes, 
                           portion_controls=portion_controls, 
                           buying_habits=buying_habits, 
                           behavioral=behavioral,
                           expiring_items=expiring_items)

@bp.route('/generate_insights', methods=['POST'])
@login_required
def generate_insights():
    user_id = session.get('user_id')
    
    inventory = FoodInventory.query.filter_by(user_id=user_id, status='Available').all()
    waste_logs = db.session.query(WasteLog, FoodInventory.name).join(
        FoodInventory, WasteLog.food_id == FoodInventory.food_id
    ).filter(WasteLog.user_id == user_id).order_by(WasteLog.logged_at.desc()).limit(15).all()
    
    inv_str = ", ".join([f"{item.name} (Exp: {item.expiry_date.strftime('%Y-%m-%d')})" for item in inventory]) if inventory else "Empty Inventory"
    waste_str = ", ".join([f"{log[0].action} {log[0].quantity_affected} of {log[1]}" for log in waste_logs]) if waste_logs else "No recent waste"
    
    ai_data = generate_ai_insights(inv_str, waste_str)
    
    if not ai_data:
        return jsonify({'success': False, 'message': 'Failed to reach the AI service.'}), 500
        
    if 'error' in ai_data:
        return jsonify({'success': False, 'message': f'AI Error: {ai_data["error"]}'}), 500
        
    try:
        for rec in ai_data.get('recipes', []):
            db.session.add(AIRecommendation(user_id=user_id, insight_type='recipe', title=rec.get('title'), content_data=rec))
            
        for pc in ai_data.get('portion_control', []):
            db.session.add(AIRecommendation(user_id=user_id, insight_type='portion_control', title='Portion Control', content_data={'message': pc}))
            
        for bh in ai_data.get('buying_habit', []):
            db.session.add(AIRecommendation(user_id=user_id, insight_type='buying_habit', title='Buying Habit', content_data={'message': bh}))
            
        behavioral_msg = ai_data.get('behavioral')
        if behavioral_msg:
            db.session.add(AIRecommendation(user_id=user_id, insight_type='behavioral', title='Insight', content_data={'message': behavioral_msg}))
            
        db.session.commit()
        
        recipe_count = AIRecommendation.query.filter_by(user_id=user_id, insight_type='recipe').count()
        if recipe_count > 3:
            oldest = AIRecommendation.query.filter_by(user_id=user_id, insight_type='recipe').order_by(AIRecommendation.generated_at.asc()).limit(recipe_count - 3).all()
            for r in oldest: db.session.delete(r)

        pc_count = AIRecommendation.query.filter_by(user_id=user_id, insight_type='portion_control').count()
        if pc_count > 5:
            oldest = AIRecommendation.query.filter_by(user_id=user_id, insight_type='portion_control').order_by(AIRecommendation.generated_at.asc()).limit(pc_count - 5).all()
            for r in oldest: db.session.delete(r)

        bh_count = AIRecommendation.query.filter_by(user_id=user_id, insight_type='buying_habit').count()
        if bh_count > 5:
            oldest = AIRecommendation.query.filter_by(user_id=user_id, insight_type='buying_habit').order_by(AIRecommendation.generated_at.asc()).limit(bh_count - 5).all()
            for r in oldest: db.session.delete(r)

        db.session.commit()

        log_audit(user_id, "Generated new AI Insights")
        return jsonify({'success': True, 'message': 'AI Insights generated successfully!'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@bp.route('/customer_service')
@login_required
def customer_service():
    return render_template('user/customer_service.html')

@bp.route('/report_bug')
@login_required
def report_bug():
    return render_template('user/report_bug.html')