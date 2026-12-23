# Souqly API

REST API for Souqly, an online store: products, categories, carts, orders, coupons, reviews and Stripe payments.

## Admin dashboard

A separate web app for managing the data in this API.

- Repository: [mohamed-elshami/souqly-dashboard](https://github.com/mohamed-elshami/souqly-dashboard)
- Live demo: [souqly-dashboard.vercel.app](https://souqly-dashboard.vercel.app/)

## Features

- Sign up with email confirmation, sign in, password reset
- User roles: `user`, `seller`, `admin`
- Categories, subcategories, brands and products, with image uploads
- Search, filter, sort, field selection and pagination
- Cart, coupons, wishlist, addresses and reviews
- Cash orders and Stripe card checkout

## Built with

Node.js, Express, MongoDB (Mongoose), JWT, Joi, Multer, Cloudinary, Nodemailer and Stripe.

## Getting started

You need Node.js 24, a MongoDB database, and accounts for Cloudinary, Stripe and Gmail.

```bash
npm install
cp .env.example .env   # then fill in the values
npm start
```

The server runs on `http://localhost:4000`.

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | Server port (default 4000) |
| `MOOD` | `dev` adds stack traces to error responses |
| `DBCONNECTION` | MongoDB connection string |
| `SECRETE_KEY` | Signs login tokens. Use a long random value |
| `EMAIL` | Gmail account that sends emails |
| `APP_PASSWORD` | Google app password for that account |
| `SEND_EMAIL` | Sender address shown in emails |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads |
| `STRIPE_SECRET_KEY` | Card payments |
| `STRIPE_WEBHOOK_SECRET` | Verifies Stripe webhook calls |

Never commit `.env`.

## Using the API

- Base path: `/api/v1`
- Send the login token in a `token` header.
- Passwords are `#` followed by 5 to 15 letters or digits.
- Email addresses must end with `.com`.
- A new account must confirm its email before signing in. The link in that email is set in `src/email/template.js`.
- To create the first admin, set that user's `role` to `admin` in the database.

## Endpoints

| Resource | Endpoints |
|---|---|
| Auth | `POST /auth/signUp`, `POST /auth/signIn`, `GET /auth/confirmEmail/:token`, `PATCH /auth/forgotPassword`, `PATCH /auth/resetPassword`, `PATCH /auth/updatePassword`, `PUT /auth/updateData` |
| Users | `GET, POST /users`, `GET, PUT, PATCH, DELETE /users/:id`, `PATCH /users/changePassword`, `POST /users/image` |
| Categories | `GET, POST /categories`, `GET, PUT, DELETE /categories/:id`, `GET /categories/:id/subCategories` |
| Subcategories | `GET, POST /subCategories`, `GET, PUT, DELETE /subCategories/:id` |
| Brands | `GET, POST /brands`, `GET, PUT, DELETE /brands/:id` |
| Products | `GET, POST /products`, `GET, PUT, DELETE /products/:id` |
| Cart | `GET, POST /cart`, `PUT, PATCH /cart/:itemId`, `DELETE /cart/:cartId` |
| Coupons | `GET, POST, PUT /coupon` (`PUT` applies a coupon), `GET, PATCH, DELETE /coupon/:id` |
| Orders | `GET /order`, `GET /order/user`, `POST /order/:cartId`, `POST /order/checkout-session/:cartId` |
| Reviews | `GET, POST /reviews`, `GET, PUT, DELETE /reviews/:id` |
| Wishlist | `GET /wishList`, `POST, DELETE /wishList/:productId` |
| Address | `POST /address`, `DELETE /address/:id` |

Stripe sends payment events to `POST /webhook` (outside `/api/v1`).

`GET /health` (also outside `/api/v1`) needs no login. It answers 200 when the database is connected, and 503 when it is not.

List endpoints for products, categories and similar accept `page`, `limit`, `sort`, `fields` and `keyword`.

## Testing with Bruno

1. In [Bruno](https://www.usebruno.com/), choose **Open Collection** and select the `bruno` folder.
2. Pick the **Local** environment.
3. Set `email` and the secret variable `password`.
4. Run **Auth / Sign in**. It saves `token` for the other requests.

File fields are switched off by default. Turn one on and choose a file to upload an image.

## Deploying to Vercel

1. Import the repository in Vercel. `vercel.json` sends every request to `server.js`.
2. Add the environment variables above, with `MOOD=prod`. `PORT` is not needed.
3. Allow Vercel to connect to your database.
4. After the first deploy, put your Vercel address in `src/email/template.js`, in the Bruno **Vercel** environment, and in the Stripe webhook (`https://<your-app>.vercel.app/webhook`).

Vercel limits request bodies to 4.5 MB, so larger uploads fail.

## Author

Mohamed-El-Shame

## License

ISC
