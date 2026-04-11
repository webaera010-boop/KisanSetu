import express from 'express';
import cors from 'cors';
import nodemailer from 'nodemailer';
import { Vonage } from '@vonage/server-sdk';
import path from 'path';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const app = express();
const PORT = 3000;

let lastLogs: string[] = [];
const log = (...args: any[]) => {
  const msg = args.map(arg => typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)).join(' ');
  console.log(msg);
  lastLogs.push(`[${new Date().toISOString()}] ${msg}`);
  if (lastLogs.length > 50) lastLogs.shift();
};

log("GOOGLE_APPS_SCRIPT_URL is present:", !!process.env.GOOGLE_APPS_SCRIPT_URL);
if (process.env.GOOGLE_APPS_SCRIPT_URL) {
  log("GOOGLE_APPS_SCRIPT_URL starts with:", process.env.GOOGLE_APPS_SCRIPT_URL.trim().substring(0, 10) + "...");
}

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/debug-logs', (req, res) => {
  res.send(`
    <html>
      <body style="background: #1a1a1a; color: #00ff00; font-family: monospace; padding: 20px;">
        <h1>Server Debug Logs</h1>
        <pre>${lastLogs.join('\n')}</pre>
        <script>setTimeout(() => location.reload(), 5000);</script>
      </body>
    </html>
  `);
});

// Setup Nodemailer
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'webaera.010@gmail.com',
    pass: process.env.EMAIL_PASS || 'dummy_password' // Use app password in production
  }
});

// Setup Vonage
const vonage = new Vonage({
  apiKey: process.env.VONAGE_API_KEY || 'dummy_api_key',
  apiSecret: process.env.VONAGE_API_SECRET || 'dummy_api_secret'
});

const OWNER_EMAIL = 'webaera.010@gmail.com';
const OWNER_PHONE = '917058102054';

app.post('/api/orders', async (req, res) => {
  try {
    log("Received order request. Body:", req.body);
    const { customer, items, total, pincodeDetails, paymentMethod } = req.body;
    
    if (!items || items.length === 0) {
      log("Order failed: No items in cart.");
      return res.status(400).json({ success: false, error: 'Your cart is empty. Please add items before checking out.' });
    }

    const orderId = `KS-${Math.floor(1000 + Math.random() * 9000)}`;
    const city = pincodeDetails?.city || 'N/A';
    const state = pincodeDetails?.state || 'N/A';

    log(`Processing Order: ${orderId} for ${customer?.name || 'Unknown'}`);

    // 1. Send Customer Email
    const customerMailOptions = {
      from: OWNER_EMAIL,
      to: customer.email,
      subject: `Order Confirmation - KisanSetu #${orderId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-w: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #22c55e; padding: 20px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0;">KisanSetu</h1>
            <p style="color: #ffffff; margin: 5px 0 0 0;">Order Confirmation #${orderId}</p>
          </div>
          <div style="padding: 20px;">
            <p>Dear ${customer.name},</p>
            <p>Thank you for your order! We have received your order and are processing it. Payment will be collected via <strong>${paymentMethod}</strong>.</p>
            <h3>Order Details:</h3>
            <table style="width: 100%; border-collapse: collapse;">
              ${items.map((item: any) => `
                <tr style="border-bottom: 1px solid #eee;">
                  <td style="padding: 10px 0;">
                    <div style="font-weight: bold;">${item.name}</div>
                    <div style="font-size: 12px; color: #666;">Qty: ${item.quantity} x ₹${item.price}</div>
                  </td>
                  <td style="padding: 10px 0; text-align: right; font-weight: bold;">
                    ₹${item.price * item.quantity}
                  </td>
                </tr>
              `).join('')}
            </table>
            <div style="text-align: right; margin-top: 20px; border-top: 2px solid #22c55e; padding-top: 10px;">
              <h2 style="margin: 0; color: #22c55e;">Total: ₹${total}</h2>
            </div>
            <div style="margin-top: 30px; padding: 15px; background-color: #f9fafb; border-radius: 8px;">
              <h4 style="margin-top: 0;">Delivery Address:</h4>
              <p style="margin: 0;">${customer.address}</p>
              <p style="margin: 0;">${city}, ${state} - ${customer.pincode}</p>
              <p style="margin: 0;">Phone: ${customer.phone}</p>
            </div>
          </div>
          <div style="background-color: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280;">
            <p>If you have any questions, please contact us at ${OWNER_EMAIL}</p>
          </div>
        </div>
      `
    };

    // 2. Send Owner Email
    const ownerMailOptions = {
      from: OWNER_EMAIL,
      to: OWNER_EMAIL,
      subject: `New Order Alert #${orderId} - ${customer.name}`,
      html: `
        <h2>New Order Received!</h2>
        <p><strong>Order ID:</strong> ${orderId}</p>
        <p><strong>Customer:</strong> ${customer.name} (${customer.email})</p>
        <p><strong>Phone:</strong> ${customer.phone}</p>
        <p><strong>Address:</strong> ${customer.address}, ${city}, ${state} - ${customer.pincode}</p>
        <p><strong>Payment Method:</strong> ${paymentMethod}</p>
        <h3>Items:</h3>
        <ul>
          ${items.map((item: any) => `<li>${item.name} - Qty: ${item.quantity} - ₹${item.price * item.quantity}</li>`).join('')}
        </ul>
        <h3>Total: ₹${total}</h3>
      `
    };

    // 1 & 2. Send Emails
    try {
      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        if (customer.email) {
          try {
            await transporter.sendMail(customerMailOptions);
            log("Customer email sent successfully.");
          } catch (custErr) {
            log("Error sending customer email:", custErr);
          }
        } else {
          log("No customer email provided, skipping customer email.");
        }
        
        try {
          await transporter.sendMail(ownerMailOptions);
          log("Owner email sent successfully.");
        } catch (ownErr) {
          log("Error sending owner email:", ownErr);
        }
      } else {
        log("Email credentials not set. Mocking email send.");
      }
    } catch (emailError) {
      log("Error in email block:", emailError);
    }

    // 3. Update Google Sheet via Apps Script
    if (process.env.GOOGLE_APPS_SCRIPT_URL) {
      try {
        const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL.trim();
        log("Processing Order Items:", items);
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-GB').replace(/\//g, '-');
        const timeStr = now.toLocaleTimeString('en-GB');

        const sheetData = {
          // USER REQUESTED FORMAT
          orderId: orderId,
          name: customer.name || 'Unknown',
          phone: customer.phone || 'N/A',
          total: total.toString(),
          cart: items.map((item: any) => ({
            name: item.name,
            qty: `${item.quantity} ${item.unit || ''}`.trim(),
            price: item.price.toString()
          })),

          // ADDITIONAL DATA FOR THE SHEET (KEEPING FOR ROBUSTNESS)
          "Order ID": orderId,
          "Customer Name": customer.name || 'Unknown',
          "Order Details": items.map((item: any) => `${item.name} (x${item.quantity})`).join(', '),
          "Date": dateStr,
          "Time": timeStr,
          "Customer-Ph no": customer.phone || 'N/A',
          "Total Price": total || 0,
          timestamp: now.toISOString(),
          email: customer.email || 'N/A',
          address: `${customer.address || ''}, ${city}, ${state} - ${customer.pincode || ''}`,
          paymentMethod: paymentMethod || 'Cash on Delivery',
          adminEmail: OWNER_EMAIL
        };

        log("Data being sent to Apps Script:", sheetData);
        log("Attempting to send data to Google Apps Script:", scriptUrl);
        
        const sheetResponse = await axios.post(scriptUrl, sheetData, {
          headers: { 
            'Content-Type': 'application/json',
            'User-Agent': 'KisanSetu-Server/1.0'
          },
          maxRedirects: 5,
          timeout: 10000,
          validateStatus: (status) => status >= 200 && status < 400
        });

        log(`Google Apps Script Response Status: ${sheetResponse.status}`);
        log(`Google Apps Script Response Data:`, sheetResponse.data);

        log("Google Sheet update request sent successfully.");
      } catch (sheetError: any) {
        log("Error connecting to Apps Script:", sheetError.message);
        if (sheetError.response) {
          log("Response Status:", sheetError.response.status);
          log("Response Data:", sheetError.response.data);
          log("Response Headers:", sheetError.response.headers);
        }
        if (sheetError.config) {
          log("Request URL:", sheetError.config.url);
          log("Request Headers:", sheetError.config.headers);
        }
      }
    } else {
      log("GOOGLE_APPS_SCRIPT_URL is not defined in environment variables.");
    }

    // 4. Send SMS via Vonage
    try {
      const vKey = process.env.VONAGE_API_KEY;
      const vSecret = process.env.VONAGE_API_SECRET;
      
      if (vKey && vSecret && vKey !== 'dummy_api_key' && vSecret !== 'dummy_api_secret') {
        const smsText = `New Order from ${customer.name}! Total: ₹${total}. Check dashboard for details.`;
        const response: any = await vonage.sms.send({
          to: OWNER_PHONE,
          from: "Vonage APIs",
          text: smsText
        });

        if (response.messages[0].status === '0') {
          log("SMS sent successfully.");
        } else {
          log("Vonage SMS Error:", response.messages[0]['error-text']);
        }
      } else {
        log("Vonage credentials not set or using dummy values. Skipping SMS.");
      }
    } catch (smsError: any) {
      log("Error sending SMS:", smsError.message || smsError);
      // Extract detailed error from Vonage SDK if available
      if (smsError.response?.data) {
        log("Vonage API Response:", JSON.stringify(smsError.response.data));
      }
      if (smsError.messages) {
        log("Vonage Message Details:", JSON.stringify(smsError.messages));
      }
    }

    res.status(200).json({ success: true, message: 'Order processed successfully', orderId });
  } catch (error) {
    console.error("Order processing error:", error);
    res.status(500).json({ success: false, error: 'Failed to process order' });
  }
});

app.post('/api/order-status', async (req, res) => {
  try {
    const { customerEmail, customerName, status, orderId } = req.body;

    const mailOptions = {
      from: OWNER_EMAIL,
      to: customerEmail,
      subject: `Order Status Update - ${status}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-w: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #3b82f6; padding: 20px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0;">KisanSetu</h1>
            <p style="color: #ffffff; margin: 5px 0 0 0;">Order Status Update</p>
          </div>
          <div style="padding: 20px;">
            <p>Dear ${customerName},</p>
            <p>Your order status has been updated to: <strong>${status}</strong>.</p>
            <p>Thank you for shopping with us!</p>
          </div>
        </div>
      `
    };

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      await transporter.sendMail(mailOptions);
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Status update error:", error);
    res.status(500).json({ success: false });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
