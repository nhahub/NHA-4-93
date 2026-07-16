import {createTransport} from "nodemailer";

const sendOTP = async (email , otp )=>{
    const transporter = createTransport({
        service:"gmail",
        auth:{
            user:process.env.EMAIL_USER,
            pass:process.env.EMAIL_PASS
        }
    });
    await transporter.sendMail({
        from : process.env.EMAIL_USER,
        to: email,
        subject:"OTP verification",
        text:`your OTP is ${otp} `,
        html:`<p> your otp is ${otp}`
        
    })
}

export default sendOTP;