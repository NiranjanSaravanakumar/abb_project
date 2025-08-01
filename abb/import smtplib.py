import smtplib
from email.mime.text import MIMEText

def send_alert_email():
    sender_email = "rithikaarsha@gmail.com"
    receiver_email = "daniel.jayseelan@gmail.com"
    app_password = "abcd efgh ijkl mnop"  # Replace this without spaces

    subject = "Workshop Watch: Hello!"
    body = """\
Hello Daniel,

This is a test email sent from my Workshop-Watch alert module.

Thanks!
"""

    msg = MIMEText(body)
    msg["Subject"] = subject
    msg["From"] = sender_email
    msg["To"] = receiver_email

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(sender_email, app_password)
            server.send_message(msg)
        print("✅ Email sent successfully!")
    except smtplib.SMTPAuthenticationError:
        print("❌ Authentication failed. Check your email or app password.")
    except smtplib.SMTPConnectError:
        print("❌ Could not connect to the SMTP server.")
    except Exception as e:
        print("❌ Failed to send email:", e)

send_alert_email()
