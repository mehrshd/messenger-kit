
import express, { type Express } from 'express';
import cors from 'cors';
import cookieParser from "cookie-parser";

import register from './routes/auth/register.ts';
import login from './routes/auth/login.ts';
import verifyCode from './routes/verifi2FA/index.ts';
import profile from './routes/profile/profile.ts';
import twoFactor from './routes/twoFactor/twoFactor.ts';
import updatePassword from './routes/updatePassword/updatePassword.ts';

import forgotPassword from './routes/forgotpass/forgotpass.ts';

import errorMiddleware from './middleware/errorMiddleware.ts';
import updateEmail from './routes/updateEmail/updateEmail.ts';
import updateProfile from './routes/updateProfile/updateProfile.ts';
import deleteAccount from './routes/deleteAccount/deleteAccount.ts';
import chat from './routes/chat/chat.routes.ts';
import { uploadDir } from "./utils/uploadStorage.ts";
import accountRoutes from "./routes/account/account.routes.ts";

import user from './routes/users.ts'


const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);


const app: Express = express();

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
}));

app.use(express.json());
app.use(cookieParser());


app.use(register);
app.use(login);
app.use('/verifyCode', verifyCode);
app.use(profile);
app.use(twoFactor);

app.use("/forgotPassword", forgotPassword);

app.use(updatePassword);
app.use(updateEmail);
app.use(updateProfile);

app.use("/accounts", accountRoutes);
app.use(deleteAccount);
app.use(chat);

app.use(user);

app.use("/uploads", express.static(uploadDir));

app.use(errorMiddleware);

app.use((req, res) => {
    res.status(404).send("Sorry, can't find that!");
});

export default app;
