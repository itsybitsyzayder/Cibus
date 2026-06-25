import os
from werkzeug.utils import secure_filename
from flask import Blueprint, render_template, request, jsonify, session, current_app
from app.models import SupportTicket, Feedback
from app import db
from app.utils import log_audit

bp = Blueprint('guest_routes', __name__)

@bp.route('/')
def home():
    return render_template('guest/index.html')

@bp.route('/about')
def about():
    return render_template('guest/about.html')

@bp.route('/help')
def help():
    return render_template('guest/help.html')

@bp.route('/contact')
def contact():
    return render_template('guest/contact.html')

@bp.route('/report')
def report():
    return render_template('guest/report.html')

@bp.route('/submit_ticket', methods=['POST'])
def submit_ticket():
    data = request.get_json()
    
    name = data.get('name')
    email = data.get('email')
    subject = data.get('subject')
    message = data.get('message')
    
    user_id = session.get('user_id')
    if session.get('email') != email:
        user_id = None
        
    try:
        new_ticket = SupportTicket(
            user_id=user_id,
            guest_name=name if not user_id else None,
            guest_email=email if not user_id else None,
            subject=subject,
            message=message,
            status='Pending'
        )
        db.session.add(new_ticket)
        db.session.commit()
        
        if user_id:
            log_audit(user_id, f"Submitted a support ticket: {new_ticket.subject}")
            
        return jsonify({'success': True, 'message': 'Ticket submitted successfully! We will get back to you soon.'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'An error occurred while submitting.'}), 500

@bp.route('/submit_feedback', methods=['POST'])
def submit_feedback():
    data = request.get_json()
    user_id = session.get('user_id')
    try:
        new_feedback = Feedback(
            user_id=user_id,
            rating=data.get('rating')
        )
        db.session.add(new_feedback)
        db.session.commit()
        
        if user_id:
            log_audit(user_id, f"Submitted feedback with {data.get('rating')} stars")
            
        return jsonify({'success': True, 'message': 'Thank you for your feedback!'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False}), 500

@bp.route('/submit_bug_report', methods=['POST'])
def submit_bug_report():
    name = request.form.get('name')
    email = request.form.get('email')
    description = request.form.get('description')
    
    user_id = session.get('user_id')
    if session.get('email') != email:
        user_id = None
        
    filename = None
    if 'file' in request.files:
        file = request.files['file']
        if file.filename != '':
            filename = secure_filename(file.filename)
            upload_dir = os.path.join(current_app.root_path, 'static', 'uploads', 'bugs')
            os.makedirs(upload_dir, exist_ok=True)
            file.save(os.path.join(upload_dir, filename))

    try:
        new_ticket = SupportTicket(
            user_id=user_id,
            guest_name=name if not user_id else None,
            guest_email=email if not user_id else None,
            subject="Bug Report",
            message=description,
            attachment=filename,
            status='Pending'
        )
        db.session.add(new_ticket)
        db.session.commit()
        
        if user_id:
            log_audit(user_id, "Submitted a bug report")
            
        return jsonify({'success': True, 'message': 'Bug report submitted successfully! Thank you for helping us improve.'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'An error occurred while submitting.'}), 500