function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString()    
}

function getOtpHtml(otp) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Your OTP</title>
      </head>

      <body style="
        margin: 0;
        padding: 0;
        background-color: #f4f4f7;
        font-family: Arial, Helvetica, sans-serif;
      ">

        <div style="
          max-width: 600px;
          margin: 40px auto;
          background-color: #ffffff;
          border-radius: 12px;
          padding: 40px;
          box-sizing: border-box;
        ">

          <h1 style="
            margin: 0 0 20px;
            text-align: center;
            color: #222222;
            font-size: 28px;
          ">
            Verify Your Email
          </h1>

          <p style="
            color: #555555;
            font-size: 16px;
            line-height: 1.6;
            text-align: center;
          ">
            Use the OTP below to verify your email address.
          </p>

          <div style="
            margin: 30px 0;
            padding: 20px;
            background-color: #f1f3f5;
            border-radius: 10px;
            text-align: center;
          ">

            <span style="
              font-size: 36px;
              font-weight: bold;
              letter-spacing: 8px;
              color: #111111;
            ">
              ${otp}
            </span>

          </div>

          <p style="
            color: #666666;
            font-size: 14px;
            line-height: 1.5;
            text-align: center;
          ">
            This OTP is valid for <strong>10 minutes</strong>.
          </p>

          <p style="
            color: #999999;
            font-size: 13px;
            line-height: 1.5;
            text-align: center;
            margin-top: 30px;
          ">
            If you did not request this OTP, you can safely ignore this email.
          </p>

          <hr style="
            border: none;
            border-top: 1px solid #eeeeee;
            margin: 30px 0;
          " />

          <p style="
            margin: 0;
            text-align: center;
            color: #999999;
            font-size: 12px;
          ">
            © 2026 Your App. All rights reserved.
          </p>

        </div>

      </body>
    </html>
  `;
}

module.exports = {generateOtp , getOtpHtml}