import axios from "axios";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const {
      CONSUMER_KEY,
      CONSUMER_SECRET,
      BUSINESS_SHORTCODE,
      PASSKEY,
      PARTYB,
      CALLBACK_URL,
    } = process.env;

    const { amount, phone } = req.body; // User's phone number & amount from frontend

    if (!amount || !phone) {
      return res.status(400).json({ error: "Amount and phone are required" });
    }

    // 1️⃣ Get OAuth token
    const auth = Buffer.from(`${CONSUMER_KEY}:${CONSUMER_SECRET}`).toString("base64");
    const tokenResponse = await axios.get(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      {
        headers: { Authorization: `Basic ${auth}` },
      }
    );

    const accessToken = tokenResponse.data.access_token;

    // 2️⃣ Generate Timestamp
    const timestamp = new Date()
      .toISOString()
      .replace(/[-:T.Z]/g, "")
      .slice(0, 14);

    // 3️⃣ Generate Password
    const password = Buffer.from(`${BUSINESS_SHORTCODE}${PASSKEY}${timestamp}`).toString("base64");

    // 4️⃣ Make STK Push request
    const stkResponse = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      {
        BusinessShortCode: BUSINESS_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: amount,
        PartyA: phone, // The number paying
        PartyB: PARTYB, // The PayBill or Till Number
        PhoneNumber: phone,
        CallBackURL: CALLBACK_URL,
        AccountReference: "Earnify Payment",
        TransactionDesc: "Payment for services",
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    return res.status(200).json(stkResponse.data);
  } catch (error) {
    console.error(error.response?.data || error.message);
    return res.status(500).json({
      error: error.response?.data || "Something went wrong",
    });
  }
}
