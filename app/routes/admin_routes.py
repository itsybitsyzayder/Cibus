from flask import Blueprint, render_template, request, jsonify, session, current_app
from app.decorators import admin_required
from app.models import Category, FoodInventory, SupportTicket, User, AuditLog, Article, DailyTip, Announcement, Feedback, WasteLog, SystemSetting
from app import db
from app.utils import log_audit
from datetime import datetime, timedelta
from sqlalchemy import func, extract
import os
from werkzeug.security import generate_password_hash
from werkzeug.utils import secure_filename

bp = Blueprint('admin_routes', __name__)

@bp.route('/dashboard')
@admin_required
def dashboard():
    total_users = User.query.filter_by(role='user').count()
    food_entries = FoodInventory.query.count()
    waste_recorded = db.session.query(func.sum(WasteLog.quantity_affected)).filter_by(action='Wasted').scalar() or 0
    open_tickets = SupportTicket.query.filter(SupportTicket.status != 'Resolved').count()
    
    today = datetime.now().date()
    current_year = datetime.now().year
    seven_days_ago = today - timedelta(days=7)

    weekly_waste = db.session.query(
        func.date(WasteLog.logged_at).label('date'),
        func.sum(WasteLog.quantity_affected).label('total_waste')
    ).filter(WasteLog.action == 'Wasted', WasteLog.logged_at >= seven_days_ago).group_by(func.date(WasteLog.logged_at)).all()
    
    weekly_data = [0] * 7
    for log in weekly_waste:
        day_index = log.date.weekday()
        weekly_data[day_index] += int(log.total_waste)
        
    monthly_waste = db.session.query(
        extract('month', WasteLog.logged_at).label('month'),
        func.sum(WasteLog.quantity_affected).label('total_waste')
    ).filter(WasteLog.action == 'Wasted', extract('year', WasteLog.logged_at) == current_year).group_by(extract('month', WasteLog.logged_at)).all()
    
    monthly_data = [0] * 12
    for log in monthly_waste:
        monthly_data[log.month - 1] += int(log.total_waste)
        
    recent_activities = AuditLog.query.order_by(AuditLog.timestamp.desc()).limit(7).all()
    
    feedbacks = Feedback.query.all()
    avg_rating = sum(f.rating for f in feedbacks) / len(feedbacks) if feedbacks else 0
    total_feedbacks = len(feedbacks)
    
    chart_data = {'monthly': monthly_data, 'weekly': weekly_data}
    
    return render_template('admin/dashboard.html', 
                           total_users=total_users, 
                           food_entries=food_entries, 
                           waste_recorded=int(waste_recorded), 
                           open_tickets=open_tickets,
                           recent_activities=recent_activities,
                           avg_rating=round(avg_rating, 1), 
                           total_feedbacks=total_feedbacks,
                           chart_data=chart_data)

@bp.route('/manage_users')
@admin_required
def manage_users():
    users = User.query.all()
    return render_template('admin/manage_users.html', users=users)

@bp.route('/add_user', methods=['POST'])
@admin_required
def add_user():
    full_name = request.form.get('full_name')
    email = request.form.get('email')
    password = request.form.get('password')
    role = request.form.get('role')

    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'Email already exists.'}), 400

    hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
    new_user = User(
        full_name=full_name, 
        email=email, 
        password_hash=hashed_password, 
        role=role, 
        status='active'
    )

    if 'profile_picture' in request.files:
        file = request.files['profile_picture']
        if file.filename != '':
            filename = secure_filename(file.filename)
            upload_dir = os.path.join(current_app.root_path, 'static', 'uploads', 'profiles')
            os.makedirs(upload_dir, exist_ok=True)
            file.save(os.path.join(upload_dir, filename))
            new_user.profile_picture = filename

    db.session.add(new_user)
    db.session.commit()
    log_audit(session.get('user_id'), f"Added new user: {email}")
    return jsonify({'success': True, 'message': 'User added successfully!'})

@bp.route('/toggle_user_status/<int:target_user_id>', methods=['POST'])
@admin_required
def toggle_user_status(target_user_id):
    user = User.query.get(target_user_id)
    if not user:
        return jsonify({'success': False, 'message': 'User not found.'}), 404
    
    if user.user_id == session.get('user_id'):
        return jsonify({'success': False, 'message': 'You cannot deactivate your own admin account.'}), 400

    user.status = 'inactive' if user.status == 'active' else 'active'
    db.session.commit()
    
    admin_id = session.get('user_id')
    log_audit(admin_id, f"Changed status of user '{user.email}' to {user.status.upper()}")
    
    return jsonify({'success': True, 'message': f'User successfully marked as {user.status}.'})

@bp.route('/update_user/<int:target_user_id>', methods=['POST'])
@admin_required
def update_user(target_user_id):
    user = User.query.get_or_404(target_user_id)
    
    user.full_name = request.form.get('full_name', user.full_name)
    user.email = request.form.get('email', user.email)
    user.role = request.form.get('role', user.role)

    new_password = request.form.get('password')
    if new_password and new_password.strip() != "":
        user.password_hash = generate_password_hash(new_password, method='pbkdf2:sha256')
        
    if 'profile_picture' in request.files:
        file = request.files['profile_picture']
        if file.filename != '':
            filename = secure_filename(file.filename)
            upload_dir = os.path.join(current_app.root_path, 'static', 'uploads', 'profiles')
            os.makedirs(upload_dir, exist_ok=True)
            filepath = os.path.join(upload_dir, filename)
            file.save(filepath)
            user.profile_picture = filename

    db.session.commit()
    log_audit(session.get('user_id'), f"Updated user profile for: {user.email}")
    
    return jsonify({'success': True, 'message': 'User updated successfully!'})

@bp.route('/manage_contents')
@admin_required
def manage_contents():
    articles = Article.query.order_by(Article.published_at.desc()).all()
    tips = DailyTip.query.order_by(DailyTip.created_at.desc()).all()
    return render_template('admin/manage_contents.html', articles=articles, tips=tips)

@bp.route('/add_article', methods=['POST'])
@admin_required
def add_article():
    data = request.get_json()
    status = data.get('status')
    
    new_article = Article(
        admin_id=session.get('user_id'),
        title=data.get('title'),
        category=data.get('category'),
        content=data.get('content'),
        status=status,
        published_at=datetime.now() if status == 'Published' else None
    )
    db.session.add(new_article)
    db.session.commit()
    
    log_audit(session.get('user_id'), f"Added Article: {new_article.title}")
    return jsonify({'success': True, 'message': 'Article saved successfully!'})

@bp.route('/delete_article/<int:article_id>', methods=['DELETE'])
@admin_required
def delete_article(article_id):
    article = Article.query.get_or_404(article_id)
    db.session.delete(article)
    db.session.commit()

    log_audit(session.get('user_id'), f"Deleted Article: {article.title}")
    return jsonify({'success': True})

@bp.route('/update_article/<int:article_id>', methods=['POST'])
@admin_required
def update_article(article_id):
    article = Article.query.get_or_404(article_id)
    data = request.get_json()
    
    new_status = data.get('status')
    
    if article.status == 'Draft' and new_status == 'Published':
        article.published_at = datetime.now()
        
    article.title = data.get('title')
    article.category = data.get('category')
    article.content = data.get('content')
    article.status = new_status
    
    db.session.commit()
    
    log_audit(session.get('user_id'), f"Updated Article: {article.title}")
    return jsonify({'success': True})

@bp.route('/add_tip', methods=['POST'])
@admin_required
def add_tip():
    data = request.get_json()
    new_tip = DailyTip(
        admin_id=session.get('user_id'),
        title=data.get('title'),
        description=data.get('description')
    )
    db.session.add(new_tip)
    db.session.commit()
    
    log_audit(session.get('user_id'), f"Added new Daily Tip: {new_tip.title}")
    return jsonify({'success': True, 'message': 'Tip added successfully!'})

@bp.route('/update_tip/<int:tip_id>', methods=['POST'])
@admin_required
def update_tip(tip_id):
    tip = DailyTip.query.get_or_404(tip_id)
    data = request.get_json()
    tip.title = data.get('title')
    tip.description = data.get('description')
    db.session.commit()

    log_audit(session.get('user_id'), f"Updated Daily Tip: {tip.title}")
    return jsonify({'success': True})

@bp.route('/delete_tip/<int:tip_id>', methods=['DELETE'])
@admin_required
def delete_tip(tip_id):
    tip = DailyTip.query.get_or_404(tip_id)
    db.session.delete(tip)
    db.session.commit()
    
    log_audit(session.get('user_id'), f"Deleted Daily Tip: {tip.title}")
    return jsonify({'success': True, 'message': 'Tip deleted.'})

@bp.route('/waste_analytics')
@admin_required
def waste_analytics():
    today = datetime.now().date()
    current_year = today.year
    seven_days_ago = today - timedelta(days=7)
    
    total_waste = db.session.query(func.sum(WasteLog.quantity_affected)).filter_by(action='Wasted').scalar() or 0
    active_users = User.query.filter_by(role='user').count()
    avg_waste = int(total_waste / active_users) if active_users > 0 else 0
    
    day_waste = db.session.query(
        func.dayname(WasteLog.logged_at).label('day'),
        func.sum(WasteLog.quantity_affected).label('total')
    ).filter(WasteLog.action == 'Wasted').group_by(func.dayname(WasteLog.logged_at)).order_by(func.sum(WasteLog.quantity_affected).desc()).first()
    peak_day = day_waste.day if day_waste else "None"

    category_waste_all = db.session.query(
        Category.name,
        func.sum(WasteLog.quantity_affected).label('total')
    ).join(FoodInventory, WasteLog.food_id == FoodInventory.food_id)\
     .join(Category, FoodInventory.category_id == Category.category_id)\
     .filter(WasteLog.action == 'Wasted')\
     .group_by(Category.name).order_by(func.sum(WasteLog.quantity_affected).desc()).all()
     
    most_wasted_cat = category_waste_all[0][0] if category_waste_all else "None"

    weekly_waste = db.session.query(
        func.date(WasteLog.logged_at).label('date'),
        func.sum(WasteLog.quantity_affected).label('total_waste')
    ).filter(WasteLog.action == 'Wasted', WasteLog.logged_at >= seven_days_ago).group_by(func.date(WasteLog.logged_at)).all()
    
    weekly_data = [0] * 7
    for log in weekly_waste:
        weekly_data[log.date.weekday()] += int(log.total_waste)

    weekly_cat_waste = db.session.query(
        Category.name, func.sum(WasteLog.quantity_affected).label('total')
    ).join(FoodInventory, WasteLog.food_id == FoodInventory.food_id)\
     .join(Category, FoodInventory.category_id == Category.category_id)\
     .filter(WasteLog.action == 'Wasted', WasteLog.logged_at >= seven_days_ago)\
     .group_by(Category.name).all()
     
    weekly_cat_labels = [row[0] for row in weekly_cat_waste]
    weekly_cat_data = [int(row[1]) for row in weekly_cat_waste]

    monthly_waste = db.session.query(
        extract('month', WasteLog.logged_at).label('month'),
        func.sum(WasteLog.quantity_affected).label('total_waste')
    ).filter(WasteLog.action == 'Wasted', extract('year', WasteLog.logged_at) == current_year).group_by(extract('month', WasteLog.logged_at)).all()
    
    monthly_data = [0] * 12
    for log in monthly_waste:
        monthly_data[log.month - 1] += int(log.total_waste)

    monthly_cat_waste = db.session.query(
        Category.name, func.sum(WasteLog.quantity_affected).label('total')
    ).join(FoodInventory, WasteLog.food_id == FoodInventory.food_id)\
     .join(Category, FoodInventory.category_id == Category.category_id)\
     .filter(WasteLog.action == 'Wasted', extract('year', WasteLog.logged_at) == current_year)\
     .group_by(Category.name).all()
     
    monthly_cat_labels = [row[0] for row in monthly_cat_waste]
    monthly_cat_data = [int(row[1]) for row in monthly_cat_waste]

    chart_data = {
        'weekly': weekly_data,
        'monthly': monthly_data,
        'weekly_cat_labels': weekly_cat_labels,
        'weekly_cat_data': weekly_cat_data,
        'monthly_cat_labels': monthly_cat_labels,
        'monthly_cat_data': monthly_cat_data
    }
    
    return render_template('admin/waste_analytics.html',
                           total_waste=int(total_waste),
                           avg_waste=avg_waste,
                           most_wasted_cat=most_wasted_cat,
                           peak_day=peak_day,
                           chart_data=chart_data)

@bp.route('/manage_categories')
@admin_required
def manage_categories():
    categories = Category.query.all()
    
    category_data = []
    for cat in categories:
        item_count = FoodInventory.query.filter_by(category_id=cat.category_id).count()
        category_data.append({
            'id': cat.category_id,
            'name': cat.name,
            'count': item_count
        })
        
    return render_template('admin/manage_categories.html', categories=category_data)

@bp.route('/add_category', methods=['POST'])
@admin_required
def add_category():
    data = request.get_json()
    category_name = data.get('name')

    if Category.query.filter_by(name=category_name).first():
        return jsonify({'success': False, 'message': 'Category already exists.'}), 400

    new_cat = Category(name=category_name)
    db.session.add(new_cat)
    db.session.commit()

    log_audit(session.get('user_id'), f"Added new category: {category_name}")
    return jsonify({'success': True, 'message': 'Category added!'})

@bp.route('/delete_category/<int:cat_id>', methods=['DELETE'])
@admin_required
def delete_category(cat_id):
    category = Category.query.get(cat_id)
    if not category:
        return jsonify({'success': False, 'message': 'Category not found.'}), 404
        
    if FoodInventory.query.filter_by(category_id=cat_id).count() > 0:
        return jsonify({'success': False, 'message': 'Cannot delete category. Food items are linked to it.'}), 400

    db.session.delete(category)
    db.session.commit()

    log_audit(session.get('user_id'), f"Deleted category: {category.name}")
    return jsonify({'success': True})

@bp.route('/support_tickets')
@admin_required
def support_tickets():
    tickets = SupportTicket.query.order_by(SupportTicket.created_at.desc()).all()
    return render_template('admin/support_tickets.html', tickets=tickets)

@bp.route('/update_ticket/<int:ticket_id>', methods=['POST'])
@admin_required
def update_ticket(ticket_id):
    ticket = SupportTicket.query.get_or_404(ticket_id)
    data = request.get_json()
    
    ticket.status = data.get('status')
    db.session.commit()
    
    log_audit(session.get('user_id'), f"Updated ticket #{ticket_id} status to {ticket.status}")
    return jsonify({'success': True, 'message': 'Ticket status updated.'})

@bp.route('/delete_ticket/<int:ticket_id>', methods=['DELETE'])
@admin_required
def delete_ticket(ticket_id):
    ticket = SupportTicket.query.get_or_404(ticket_id)
    db.session.delete(ticket)
    db.session.commit()
    
    log_audit(session.get('user_id'), f"Deleted ticket #{ticket_id}")
    return jsonify({'success': True, 'message': 'Ticket deleted.'})

@bp.route('/announcements')
@admin_required
def announcements():
    announcements_list = Announcement.query.order_by(Announcement.sent_at.desc()).all()
    return render_template('admin/announcements.html', announcements=announcements_list)

@bp.route('/add_announcement', methods=['POST'])
@admin_required
def add_announcement():
    data = request.get_json()
    
    type_map = {
        'standard': 'Standard Announcement',
        'alert': 'Broadcast Alert'
    }
    
    new_announcement = Announcement(
        admin_id=session.get('user_id'),
        subject=data.get('subject'),
        type=type_map.get(data.get('type'), 'Standard Announcement'),
        message=data.get('message'),
        status=data.get('status', 'Draft'),
        sent_at=datetime.now() if data.get('status') == 'Published' else None
    )
    db.session.add(new_announcement)
    db.session.commit()
    
    log_audit(session.get('user_id'), f"Created announcement ({new_announcement.status}): {new_announcement.subject}")
    return jsonify({'success': True, 'message': 'Announcement saved!'})

@bp.route('/update_announcement/<int:ann_id>', methods=['POST'])
@admin_required
def update_announcement(ann_id):
    ann = Announcement.query.get_or_404(ann_id)
    data = request.get_json()
    
    new_status = data.get('status')
    
    if ann.status == 'Draft' and new_status == 'Published':
        ann.sent_at = datetime.now()
        
    type_map = {'standard': 'Standard Announcement', 'alert': 'Broadcast Alert'}
    
    ann.subject = data.get('subject')
    ann.type = type_map.get(data.get('type'), ann.type)
    ann.message = data.get('message')
    ann.status = new_status
    
    db.session.commit()
    log_audit(session.get('user_id'), f"Updated announcement: {ann.subject}")
    return jsonify({'success': True})

@bp.route('/audit_logs')
@admin_required
def audit_logs():
    logs = AuditLog.query.order_by(AuditLog.timestamp.desc()).all()
    return render_template('admin/audit_logs.html', logs=logs)

@bp.route('/settings')
@admin_required
def settings():
    settings_records = SystemSetting.query.all()
    settings_dict = {s.setting_key: s.setting_value for s in settings_records}
    return render_template('admin/settings.html', settings=settings_dict)

@bp.route('/update_settings', methods=['POST'])
@admin_required
def update_settings():
    data = request.get_json()
    for key, value in data.items():
        setting = SystemSetting.query.filter_by(setting_key=key).first()
        if setting:
            setting.setting_value = str(value)
        else:
            new_setting = SystemSetting(setting_key=key, setting_value=str(value))
            db.session.add(new_setting)
            
    db.session.commit()
    log_audit(session.get('user_id'), "Updated system configuration settings")
    return jsonify({'success': True, 'message': 'System settings saved successfully!'})