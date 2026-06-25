from app import db
from app.models import AuditLog
import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def log_audit(user_id, action_details):
    try:
        new_log = AuditLog(user_id=user_id, action_details=action_details)
        db.session.add(new_log)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Failed to log audit: {e}")

def send_reset_email(to_email, code):
    sender_email = "contact.cibus.company@gmail.com"
    sender_password = os.environ.get("SMTP_PASSWORD")
    
    msg = MIMEMultipart()
    msg['From'] = f"Cibus <{sender_email}>"
    msg['To'] = to_email
    msg['Subject'] = "Cibus - Your Password Reset Code"
    
    body = f"""
    Hello,

    We received a request to reset your Cibus password.
    Your 6-digit password reset code is: 

    {code}

    This code is valid for 15 minutes. If you did not request this, please ignore this email.

    Thanks,
    The Cibus Team
    """
    msg.attach(MIMEText(body, 'plain'))
    
    try:
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(sender_email, sender_password)
        server.send_message(msg)
        server.quit()
        return True
    except Exception as e:
        print(f"SMTP Error: {e}")
        return False