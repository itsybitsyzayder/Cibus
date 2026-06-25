from app import db
from datetime import datetime

class User(db.Model):
    __tablename__ = 'users'
    user_id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), nullable=False, unique=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.Enum('user', 'admin'), default='user')
    status = db.Column(db.Enum('active', 'inactive'), default='active')
    profile_picture = db.Column(db.String(255), nullable=True)
    reset_code = db.Column(db.String(6), nullable=True)
    reset_expiry = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.now)

    inventory = db.relationship('FoodInventory', backref='user', lazy=True, cascade='all, delete-orphan')
    waste_logs = db.relationship('WasteLog', backref='user', lazy=True, cascade='all, delete-orphan')

class Category(db.Model):
    __tablename__ = 'categories'
    category_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    created_at = db.Column(db.DateTime, default=datetime.now)
    
    inventory = db.relationship('FoodInventory', backref='category', lazy=True)

class FoodInventory(db.Model):
    __tablename__ = 'food_inventory'
    food_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey('categories.category_id'), nullable=False)
    name = db.Column(db.String(255), nullable=False)
    weight_unit = db.Column(db.String(50), nullable=False)
    quantity = db.Column(db.Integer, default=1)
    purchase_date = db.Column(db.Date, nullable=False)
    expiry_date = db.Column(db.Date, nullable=False)
    status = db.Column(db.Enum('Available', 'Consumed', 'Wasted', 'Expired'), default='Available')
    image_file = db.Column(db.String(255), default='foodsample.jpg')
    created_at = db.Column(db.DateTime, default=datetime.now)
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)

class WasteLog(db.Model):
    __tablename__ = 'waste_logs'
    log_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    food_id = db.Column(db.Integer, db.ForeignKey('food_inventory.food_id'), nullable=False)
    action = db.Column(db.Enum('Consumed', 'Wasted', 'Expired'), nullable=False)
    quantity_affected = db.Column(db.Integer, nullable=False)
    logged_at = db.Column(db.DateTime, default=datetime.now)

class AuditLog(db.Model):
    __tablename__ = 'audit_logs'
    audit_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    action_details = db.Column(db.String(255), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.now)

    user = db.relationship('User', backref=db.backref('audits', lazy=True))

class AIRecommendation(db.Model):
    __tablename__ = 'ai_recommendations'
    recommendation_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    insight_type = db.Column(db.Enum('recipe', 'portion_control', 'buying_habit', 'behavioral'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    content_data = db.Column(db.JSON, nullable=False)
    is_saved = db.Column(db.Boolean, default=False)
    is_dismissed = db.Column(db.Boolean, default=False)
    generated_at = db.Column(db.DateTime, default=datetime.now)

class SupportTicket(db.Model):
    __tablename__ = 'support_tickets'
    ticket_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=True)
    guest_name = db.Column(db.String(255), nullable=True)
    guest_email = db.Column(db.String(255), nullable=True)
    subject = db.Column(db.String(255), nullable=False)
    message = db.Column(db.Text, nullable=False)
    attachment = db.Column(db.String(255), nullable=True)
    status = db.Column(db.Enum('Open', 'Pending', 'Resolved'), default='Pending')
    created_at = db.Column(db.DateTime, default=datetime.now)

    user = db.relationship('User', backref=db.backref('tickets', lazy=True))

class Feedback(db.Model):
    __tablename__ = 'feedbacks'
    feedback_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=True)
    rating = db.Column(db.Integer, nullable=False)
    submitted_at = db.Column(db.DateTime, default=datetime.now)

class Article(db.Model):
    __tablename__ = 'articles'
    article_id = db.Column(db.Integer, primary_key=True)
    admin_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    category = db.Column(db.String(100), nullable=False)
    content = db.Column(db.Text, nullable=False)
    status = db.Column(db.Enum('Draft', 'Published'), default='Draft')
    published_at = db.Column(db.DateTime, nullable=True)

    admin = db.relationship('User', backref=db.backref('articles', lazy=True))

class DailyTip(db.Model):
    __tablename__ = 'daily_tips'
    tip_id = db.Column(db.Integer, primary_key=True)
    admin_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.now)

    admin = db.relationship('User', backref=db.backref('daily_tips', lazy=True))

class Announcement(db.Model):
    __tablename__ = 'announcements'
    announcement_id = db.Column(db.Integer, primary_key=True)
    admin_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    subject = db.Column(db.String(255), nullable=False)
    type = db.Column(db.Enum('Standard Announcement', 'Broadcast Alert'), nullable=False)
    message = db.Column(db.Text, nullable=False)
    status = db.Column(db.Enum('Draft', 'Published'), default='Draft')
    sent_at = db.Column(db.DateTime, default=datetime.now)
    
    admin = db.relationship('User', backref=db.backref('announcements', lazy=True))

class SystemSetting(db.Model):
    __tablename__ = 'system_settings'
    setting_id = db.Column(db.Integer, primary_key=True)
    setting_key = db.Column(db.String(100), nullable=False, unique=True)
    setting_value = db.Column(db.Text, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)

class UserAnnouncement(db.Model):
    __tablename__ = 'user_announcements'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    announcement_id = db.Column(db.Integer, db.ForeignKey('announcements.announcement_id'), nullable=False)
    is_read = db.Column(db.Boolean, default=False)
    is_deleted = db.Column(db.Boolean, default=False)