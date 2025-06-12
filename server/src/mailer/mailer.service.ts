import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

interface EmailContent {
  greeting: string;
  message: string;
  codeLabel: string;
  ctaText: string;
  additionalContent?: string;
  showSecurityNote?: boolean;
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    try {
      // Validate required environment variables
      if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        throw new Error('Email credentials not configured');
      }

      this.transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
        tls: {
          rejectUnauthorized: false // Only use this in development
        }
      });

      // Verify transporter configuration
      this.transporter.verify((error, success) => {
        if (error) {
          this.logger.error('SMTP Configuration Error:', error);
          throw new Error('Failed to configure email service');
        }
        this.logger.log('SMTP Server is ready to send emails');
      });
    } catch (error) {
      this.logger.error('Failed to initialize email transporter:', error);
      throw new InternalServerErrorException('Email service configuration failed');
    }
  }

  private getEmailContent(type: 'verification' | 'reset'): EmailContent {
    if (type === 'verification') {
      return {
        greeting: 'Hello there! 👋',
        message: 'Welcome to Chat-App! We\'re excited to have you on board. To complete your registration and secure your account, please verify your email address using the code below.',
        codeLabel: 'Verification Code',
        ctaText: 'Verify Email Address',
        additionalContent: 'Once verified, you\'ll have full access to all Chat-App features. If you didn\'t create this account, please ignore this email.',
        showSecurityNote: false
      };
    } else {
      return {
        greeting: 'Password Reset Request 🔐',
        message: 'We received a request to reset your password. If this was you, use the verification code below to proceed with resetting your password.',
        codeLabel: 'Reset Code',
        ctaText: 'Reset Password',
        additionalContent: 'For your security, this code can only be used once and will expire after 15 minutes. Always keep your login credentials secure.',
        showSecurityNote: true
      };
    }
  }

  private getEmailTemplate(type: 'verification' | 'reset', otpCode: string): string {
    const content = this.getEmailContent(type);
    
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${type === 'verification' ? 'Email Verification' : 'Password Reset'}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: 'Inter', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f8fafc;
          }
          
          .email-container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 16px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
            overflow: hidden;
          }
          
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 40px 32px;
            text-align: center;
            position: relative;
          }
          
          .logo-container {
            position: relative;
            z-index: 1;
            margin-bottom: 16px;
            display: inline-block;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.3);
          }
          
          .logo-image {
            width: 120px;
            height: 80px;
            object-fit: cover;
            display: block;
          }
          
          .logo-overlay {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: linear-gradient(135deg, rgba(102, 126, 234, 0.8) 0%, rgba(118, 75, 162, 0.8) 100%);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          
          .logo-text {
            color: white;
            font-size: 18px;
            font-weight: 700;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
            letter-spacing: 1px;
          }
          
          .header-title {
            color: white;
            font-size: 28px;
            font-weight: 700;
            margin: 0;
            position: relative;
            z-index: 1;
          }
          
          .header-subtitle {
            color: rgba(255, 255, 255, 0.9);
            font-size: 16px;
            margin: 8px 0 0 0;
            position: relative;
            z-index: 1;
          }
          
          .content {
            padding: 48px 32px;
          }
          
          .greeting {
            font-size: 20px;
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 16px;
          }
          
          .message {
            font-size: 16px;
            color: #64748b;
            margin-bottom: 32px;
            line-height: 1.7;
          }
          
          .otp-container {
            background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
            border: 2px dashed #cbd5e1;
            border-radius: 12px;
            padding: 32px;
            text-align: center;
            margin: 32px 0;
            position: relative;
          }
          
          .otp-label {
            font-size: 14px;
            font-weight: 600;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 12px;
          }
          
          .otp-code {
            font-size: 36px;
            font-weight: 700;
            color: #1e293b;
            font-family: 'Monaco', 'Menlo', monospace;
            letter-spacing: 8px;
            margin: 0;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          }
          
          .validity {
            background: #fef3c7;
            border: 1px solid #f59e0b;
            border-radius: 8px;
            padding: 16px;
            margin: 24px 0;
            display: flex;
            align-items: center;
            gap: 12px;
          }
          
          .validity-icon {
            font-size: 18px;
          }
          
          .validity-text {
            font-size: 14px;
            color: #92400e;
            font-weight: 500;
          }
          
          .cta-section {
            text-align: center;
            margin: 32px 0;
          }
          
          .cta-button {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-decoration: none;
            padding: 16px 32px;
            border-radius: 8px;
            font-weight: 600;
            font-size: 16px;
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
            transition: all 0.3s ease;
          }
          
          .cta-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(102, 126, 234, 0.5);
          }
          
          .footer {
            background: #f8fafc;
            padding: 32px;
            text-align: center;
            border-top: 1px solid #e2e8f0;
          }
          
          .footer-text {
            font-size: 14px;
            color: #64748b;
            margin-bottom: 16px;
          }
          
          .social-links {
            display: flex;
            justify-content: center;
            gap: 16px;
            margin-bottom: 16px;
          }
          
          .social-link {
            width: 40px;
            height: 40px;
            background: #e2e8f0;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            text-decoration: none;
            color: #64748b;
            transition: all 0.3s ease;
          }
          
          .social-link:hover {
            background: #667eea;
            color: white;
          }
          
          .divider {
            height: 1px;
            background: linear-gradient(to right, transparent, #e2e8f0, transparent);
            margin: 24px 0;
          }
          
          .security-note {
            background: #fef2f2;
            border: 1px solid #fecaca;
            border-radius: 8px;
            padding: 16px;
            margin: 24px 0;
          }
          
          .security-note-text {
            font-size: 14px;
            color: #dc2626;
            font-weight: 500;
          }
          
          @media (max-width: 600px) {
            .email-container {
              margin: 0;
              border-radius: 0;
            }
            
            .header, .content, .footer {
              padding: 24px 16px;
            }
            
            .otp-code {
              font-size: 28px;
              letter-spacing: 4px;
            }
            
            .header-title {
              font-size: 24px;
            }
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <div class="logo-container">
              <img src="https://images.unsplash.com/photo-1633356122544-f134324a6cee?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1170&q=80" 
                   alt="Chat-App Logo" 
                   class="logo-image" />
              <div class="logo-overlay">
                <span class="logo-text">Chat-App</span>
              </div>
            </div>
            <h1 class="header-title">${type === 'verification' ? 'Welcome to Chat-App!' : 'Password Reset'}</h1>
            <p class="header-subtitle">${type === 'verification' ? 'Please verify your email address' : 'Secure password reset request'}</p>
          </div>
          
          <div class="content">
            <div class="greeting">${content.greeting}</div>
            <p class="message">${content.message}</p>
            
            <div class="otp-container">
              <div class="otp-label">${content.codeLabel}</div>
              <h2 class="otp-code">${otpCode}</h2>
            </div>
            
            <div class="validity">
              <span class="validity-icon">⏰</span>
              <span class="validity-text">This code expires in 15 minutes for your security</span>
            </div>
            
            ${content.showSecurityNote ? `
              <div class="security-note">
                <p class="security-note-text">
                  🛡️ If you didn't request this password reset, please ignore this email and consider changing your password immediately.
                </p>
              </div>
            ` : ''}
            
            <div class="cta-section">
              <a href="#" class="cta-button">${content.ctaText}</a>
            </div>
            
            <div class="divider"></div>
            
            <p class="message">${content.additionalContent}</p>
          </div>
          
          <div class="footer">
            <p class="footer-text">Need help? Contact our support team anytime.</p>
            <div class="social-links">
              <a href="#" class="social-link">📧</a>
              <a href="#" class="social-link">💬</a>
              <a href="#" class="social-link">📱</a>
            </div>
            <div class="divider"></div>
            <p class="footer-text" style="font-size: 12px;">
              © 2024 Chat-App. All rights reserved.<br>
              This email was sent to verify your identity. Please do not share this code.
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private async sendEmail(type: 'verification' | 'reset', to: string, otpCode: string) {
    try {
      const content = this.getEmailContent(type);
      const html = this.getEmailTemplate(type, otpCode);

      const mailOptions = {
        from: `"Chat-App" <${process.env.EMAIL_USER}>`,
        to,
        subject: type === 'verification' ? 'Verify Your Email Address' : 'Reset Your Password',
        html,
      };

      const info = await this.transporter.sendMail(mailOptions);
      this.logger.log(`Email sent successfully: ${info.messageId}`);
      return info;
    } catch (error) {
      this.logger.error('Failed to send email:', error);
      throw new InternalServerErrorException('Failed to send verification email');
    }
  }

  async sendOTPEmail(to: string, otpCode: string) {
    return this.sendEmail('verification', to, otpCode);
  }

  async sendResetOTPEmail(to: string, otpCode: string) {
    return this.sendEmail('reset', to, otpCode);
  }
}