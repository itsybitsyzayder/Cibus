from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from app.config import Config

db = SQLAlchemy()

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)

    from app.routes.guest_routes import bp as guest_routes_bp
    from app.routes.user_routes import bp as user_routes_bp
    from app.routes.admin_routes import bp as admin_routes_bp
    from app.routes.auth_routes import bp as auth_routes_bp

    app.register_blueprint(guest_routes_bp)
    app.register_blueprint(auth_routes_bp, url_prefix='/auth')
    app.register_blueprint(user_routes_bp, url_prefix='/user')
    app.register_blueprint(admin_routes_bp, url_prefix='/admin')

    @app.context_processor
    def inject_announcements():
        from app.models import Announcement, User, UserAnnouncement, SystemSetting
        from flask import session
        
        published_anns = Announcement.query.filter_by(status='Published').order_by(Announcement.sent_at.desc()).all()
        
        alerts = [a for a in published_anns if a.type == 'Broadcast Alert']
        standard = [a for a in published_anns if a.type == 'Standard Announcement']
        
        recent_announcements = (alerts + standard)[:5]

        current_user = None
        user_notifications = []
        unread_count = 0

        settings_records = SystemSetting.query.all()
        system_settings = {s.setting_key: s.setting_value for s in settings_records}

        if 'system_name' not in system_settings:
            system_settings['system_name'] = 'Cibus'
        if 'system_tagline' not in system_settings:
            system_settings['system_tagline'] = 'Rethinking How We Manage Food'
        if 'expiry_threshold' not in system_settings:
            system_settings['expiry_threshold'] = '7'

        if 'user_id' in session:
            current_user = User.query.get(session['user_id'])
            published_anns = Announcement.query.filter_by(status='Published').order_by(Announcement.sent_at.desc()).all()

            for ann in published_anns:
                state = UserAnnouncement.query.filter_by(user_id=current_user.user_id, announcement_id=ann.announcement_id).first()
                if state and state.is_deleted:
                    continue
                    
                is_read = state.is_read if state else False
                if not is_read:
                    unread_count += 1
                    
                user_notifications.append({
                    'id': ann.announcement_id,
                    'subject': ann.subject,
                    'type': ann.type,
                    'message': ann.message,
                    'sent_at': ann.sent_at,
                    'is_read': is_read
                })
        
        return dict(
            recent_announcements=user_notifications[:5], 
            all_notifications=user_notifications,
            unread_count=unread_count,
            current_user=current_user,
            system_settings=system_settings
        )

    return app