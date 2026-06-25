from flask import Blueprint, request, jsonify, session, redirect, url_for, current_app
from werkzeug.security import generate_password_hash, check_password_hash
from app.models import User, UserAnnouncement
from app import db
from app.utils import log_audit, send_reset_email
import os
import random
import re
from datetime import datetime, timedelta
from werkzeug.utils import secure_filename

bp = Blueprint('auth_routes', __name__)

@bp.route('/signup', methods=['POST'])
def signup():
    data = request.get_json()
    full_name = data.get('full_name')
    email = data.get('email')
    password = data.get('password')

    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'Email address already exists.'}), 400

    if len(password) <= 7:
        return jsonify({'success': False, 'message': 'Password must be at least 8 characters long.'}), 400

    if not re.match(r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$", password):
        return jsonify({'success': False, 'message': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.'}), 400

    hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
    new_user = User(full_name=full_name, email=email, password_hash=hashed_password, role='user')

    try:
        db.session.add(new_user)
        db.session.commit()
        log_audit(new_user.user_id, "Created a new account")
        return jsonify({'success': True, 'message': 'Account created successfully!'}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'An error occurred.'}), 500
    
@bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    user = User.query.filter_by(email=email).first()

    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({'success': False, 'message': 'Invalid email or password.'}), 401

    if user.status == 'inactive':
        return jsonify({'success': False, 'message': 'This account has been deactivated. Contact support.'}), 403
    
    from app.models import SystemSetting
    from datetime import datetime
    maintenance_mode = SystemSetting.query.filter_by(setting_key='maintenance_mode').first()
    maintenance_time = SystemSetting.query.filter_by(setting_key='maintenance_time').first()
    
    is_maintenance = False
    if maintenance_mode and maintenance_mode.setting_value == 'enabled':
        is_maintenance = True
    if maintenance_time and maintenance_time.setting_value:
        try:
            m_time = datetime.strptime(maintenance_time.setting_value, '%Y-%m-%dT%H:%M')
            if datetime.now() >= m_time:
                is_maintenance = True
        except ValueError:
            pass
            
    if is_maintenance and user.role != 'admin':
        return jsonify({'success': False, 'message': 'System is currently under maintenance. Only admins can log in.'}), 403

    session.clear()
    session['user_id'] = user.user_id
    session['role'] = user.role
    session['full_name'] = user.full_name
    session['email'] = user.email

    log_audit(user.user_id, "Logged In")

    redirect_url = url_for('admin_routes.dashboard') if user.role == 'admin' else url_for('user_routes.dashboard')

    return jsonify({'success': True, 'redirect_url': redirect_url}), 200

@bp.route('/logout')
def logout():
    user_id = session.get('user_id')
    if user_id:
        log_audit(user_id, "Logged Out")
        
    session.clear()
    return redirect(url_for('guest_routes.home'))

@bp.route('/send_reset_code', methods=['POST'])
def send_reset_code():
    email = request.json.get('email')
    user = User.query.filter_by(email=email).first()
    
    if not user:
        return jsonify({'success': False, 'message': 'Email not found.'}), 404
        
    code = f"{random.randint(100000, 999999)}"
    user.reset_code = code
    user.reset_expiry = datetime.now() + timedelta(minutes=15)
    db.session.commit()
    
    if send_reset_email(email, code):
        log_audit(user.user_id, "Requested password reset code")
        return jsonify({'success': True, 'message': 'Code sent to your email.'})
    return jsonify({'success': False, 'message': 'Failed to send email. Check SMTP config.'}), 500

@bp.route('/verify_code', methods=['POST'])
def verify_code():
    data = request.json
    user = User.query.filter_by(email=data.get('email')).first()
    
    if not user or user.reset_code != data.get('code') or datetime.now() > user.reset_expiry:
        return jsonify({'success': False, 'message': 'Invalid or expired code.'}), 400
        
    return jsonify({'success': True, 'message': 'Code verified.'})

@bp.route('/reset_password', methods=['POST'])
def reset_password():
    data = request.json
    user = User.query.filter_by(email=data.get('email')).first()
    
    if not user or user.reset_code != data.get('code'):
        return jsonify({'success': False, 'message': 'Verification failed.'}), 400
        
    user.password_hash = generate_password_hash(data.get('password'), method='pbkdf2:sha256')
    user.reset_code = None
    user.reset_expiry = None
    db.session.commit()
    
    log_audit(user.user_id, "Reset password using reset code")
    return jsonify({'success': True, 'message': 'Password reset successful.'})

@bp.route('/update_profile', methods=['POST'])
def update_profile():
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
    user = User.query.get(session['user_id'])
    user.full_name = request.form.get('full_name', user.full_name)
    user.email = request.form.get('email', user.email)
    
    if 'profile_picture' in request.files:
        file = request.files['profile_picture']
        if file.filename != '':
            filename = secure_filename(file.filename)
            upload_dir = os.path.join(current_app.root_path, 'static', 'uploads', 'profiles')
            os.makedirs(upload_dir, exist_ok=True)
            filepath = os.path.join(upload_dir, filename)
            file.save(filepath)
            user.profile_picture = filename
            session['profile_picture'] = filename

    session['full_name'] = user.full_name
    session['email'] = user.email
    
    db.session.commit()
    log_audit(user.user_id, "Updated profile settings")
    return jsonify({'success': True, 'message': 'Profile updated successfully!'})

@bp.route('/mark_notification_read/<int:ann_id>', methods=['POST'])
def mark_notification_read(ann_id):
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
    user_id = session['user_id']
    state = UserAnnouncement.query.filter_by(user_id=user_id, announcement_id=ann_id).first()
    
    if not state:
        state = UserAnnouncement(user_id=user_id, announcement_id=ann_id, is_read=True)
        db.session.add(state)
    else:
        state.is_read = True
        
    db.session.commit()
    return jsonify({'success': True})

@bp.route('/delete_notification/<int:ann_id>', methods=['DELETE'])
def delete_notification(ann_id):
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
    user_id = session['user_id']
    state = UserAnnouncement.query.filter_by(user_id=user_id, announcement_id=ann_id).first()
    
    if not state:
        state = UserAnnouncement(user_id=user_id, announcement_id=ann_id, is_deleted=True)
        db.session.add(state)
    else:
        state.is_deleted = True
        
    db.session.commit()
    return jsonify({'success': True})