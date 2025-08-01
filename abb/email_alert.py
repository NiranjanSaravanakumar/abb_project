import smtplib
from email.mime.text import MIMEText
import traceback

def send_alert_email():
    sender_email = "rithikaarsha@gmail.com"
    receiver_email = "arshabegum2006@gmail.com"
    # app_password = "abcdefghijklmnop"  # Replace with your actual 16-character app password
    app_password = "zboqtkibbqvgbtmw"


    subject = "Workshop Watch: Hello!"
    body = """\
Hello Arsha,

This is a test email sent from my Workshop-Watch alert module.

Thanks!
"""

    print("📧 Creating email message...")
    msg = MIMEText(body)
    msg["Subject"] = subject
    msg["From"] = sender_email
    msg["To"] = receiver_email
    print("✅ Email message created.")

    try:
        print("🔌 Connecting to Gmail SMTP server...")
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            print("🔐 Logging in...")
            server.login(sender_email, app_password)
            print("📤 Sending email...")
            server.send_message(msg)
            print("✅ Email sent successfully!")

    except smtplib.SMTPAuthenticationError as e:
        print("❌ Authentication failed.")
        print("↪️ Error details:")
        print(f"Code: {e.smtp_code}")
        print(f"Message: {e.smtp_error.decode()}")
    except smtplib.SMTPConnectError as e:
        print("❌ Could not connect to SMTP server.")
        print(f"↪️ Error: {e}")
    except Exception as e:
        print("❌ General failure:")
        traceback.print_exc()

send_alert_email()
