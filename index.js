require("dotenv").config();
const express = require("express");
const axios = require("axios");
const bodyParser = require("body-parser");

const app = express();

// Middleware to handle form and JSON data
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Load environment variables
const {
  MPESA_CONSUMER_KEY,
  MPESA_CONSUMER_SECRET,
  MPESA_SHORTCODE,
  MPESA_PASSKEY,
  MPESA_CALLBACK_URL,
  MPESA_BASE_URL,
  MPESA_ENV,
  PORT
} = process.env;

// Function to get access token
async function getAccessToken() {
  const auth = Buffer.from(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`).toString("base64");
  try {
    const response = await axios.get(
      `${MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
      { headers: { Authorization: `Basic ${auth}` } }
    );
    return response.data.access_token;
  } catch (err) {
    console.error("Error getting access token:", err.response?.data || err.message);
    throw err;
  }
}

// Home page with styled HTML form
app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>MPESA STK Push Test</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          background: linear-gradient(to right, #0f2027, #203a43, #2c5364);
          color: #fff;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          margin: 0;
        }
        .container {
          background-color: rgba(0, 0, 0, 0.7);
          padding: 30px;
          border-radius: 12px;
          width: 360px;
          box-shadow: 0 8px 20px rgba(0,0,0,0.3);
          text-align: center;
        }
        h1 {
          margin-bottom: 20px;
          font-size: 22px;
          color: #f9d342;
        }
        label {
          display: block;
          margin-top: 10px;
          text-align: left;
          font-size: 14px;
        }
        input[type="text"], input[type="number"] {
          width: 100%;
          padding: 10px;
          margin-top: 5px;
          border-radius: 8px;
          border: none;
          outline: none;
        }
        button {
          margin-top: 20px;
          width: 100%;
          padding: 12px;
          background-color: #22c55e;
          color: #fff;
          border: none;
          border-radius: 8px;
          font-weight: bold;
          cursor: pointer;
          transition: 0.3s;
        }
        button:hover {
          background-color: #16a34a;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>earnify (${MPESA_ENV})</h1>
        <form action="/stkpush" method="POST">
          <label>Phone Number (2547XXXXXXXX):</label>
          <input type="text" name="phone" value="2547XXXXXXXX" required>

          <label>Amount:</label>
          <input type="number" name="amount" value="1" required>

          <button type="submit">Send STK Push</button>
        </form>
      </div>
    </body>
    </html>
  `);
});

// STK Push route
app.post("/stkpush", async (req, res) => {
  const phone = req.body.phone;
  const amount = req.body.amount || 1;

  try {
    const accessToken = await getAccessToken();

    const timestamp = new Date()
      .toISOString()
      .replace(/[-:TZ.]/g, "")
      .slice(0, 14);

    const password = Buffer.from(
      `${MPESA_SHORTCODE}${MPESA_PASSKEY}${timestamp}`
    ).toString("base64");

    const stkResponse = await axios.post(
      `${MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`,
      {
        BusinessShortCode: MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: amount,
        PartyA: phone,
        PartyB: MPESA_SHORTCODE,
        PhoneNumber: phone,
        CallBackURL: MPESA_CALLBACK_URL,
        AccountReference: "henry",
        TransactionDesc: "Payment for goods"
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        }
      }
    );

    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>STK Push Result</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background: linear-gradient(to right, #0f2027, #203a43, #2c5364);
            color: #fff;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
          }
          .card {
            background-color: rgba(0, 0, 0, 0.8);
            padding: 30px;
            border-radius: 12px;
            width: 420px;
            text-align: center;
            box-shadow: 0 8px 20px rgba(0,0,0,0.4);
          }
          h2 {
            color: #22c55e;
          }
          pre {
            background: #1e293b;
            padding: 12px;
            border-radius: 8px;
            text-align: left;
            overflow-x: auto;
            font-size: 13px;
          }
          a {
            display: inline-block;
            margin-top: 20px;
            padding: 10px 20px;
            background: #f9d342;
            color: #000;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
          }
          a:hover {
            background: #ffd700;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>✅ STK Push Initiated!</h2>
          <pre>${JSON.stringify(stkResponse.data, null, 2)}</pre>
          <a href="/">⬅ Back</a>
        </div>
      </body>
      </html>
    `);
  } catch (error) {
    console.error("Error initiating STK push:", error.response?.data || error.message);
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>STK Push Failed</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background: linear-gradient(to right, #8e0e00, #1f1c18);
            color: #fff;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
          }
          .card {
            background-color: rgba(0, 0, 0, 0.85);
            padding: 30px;
            border-radius: 12px;
            width: 420px;
            text-align: center;
            box-shadow: 0 8px 20px rgba(0,0,0,0.5);
          }
          h2 {
            color: #ef4444;
          }
          pre {
            background: #1e293b;
            padding: 12px;
            border-radius: 8px;
            text-align: left;
            overflow-x: auto;
            font-size: 13px;
          }
          a {
            display: inline-block;
            margin-top: 20px;
            padding: 10px 20px;
            background: #f9d342;
            color: #000;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
          }
          a:hover {
            background: #ffd700;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>❌ STK Push Failed</h2>
          <pre>${JSON.stringify(error.response?.data || error.message, null, 2)}</pre>
          <a href="/">⬅ Back</a>
        </div>
      </body>
      </html>
    `);
  }
});

// Callback URL
app.post("/callback", (req, res) => {
  console.log("STK Push Callback:", JSON.stringify(req.body, null, 2));
  res.status(200).send("Callback received");
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
