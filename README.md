# StayLink 🏨

A modern, full-stack hotel booking platform built with React and Node.js that connects travelers with accommodations worldwide.

## 🌟 Features

### For Travelers
- **Hotel Discovery**: Browse and search hotels by location, amenities, and price range
- **Room Booking**: Book rooms with detailed information including amenities, images, and pricing
- **Booking Management**: View and manage your bookings with real-time status updates
- **Secure Payments**: Integrated Stripe payment processing for seamless transactions
- **User Authentication**: Secure login and registration powered by Clerk

### For Hotel Owners
- **Hotel Registration**: Easy hotel registration and profile management
- **Room Management**: Add, edit, and manage room listings with photos and amenities
- **Room Names**: Give each room a unique, descriptive name for better identification
- **Edit & Delete Rooms**: Full CRUD operations for room management
- **Dashboard Analytics**: Track bookings, revenue, and occupancy rates
- **Booking Management**: Handle incoming bookings and confirmations

### Technical Features
- **Real-time Updates**: Live booking status and availability updates
- **Image Upload**: Cloudinary integration for hotel and room image management
- **Email Notifications**: Automated booking confirmations via Nodemailer
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **API Integration**: RESTful API with comprehensive error handling

## 🛠️ Tech Stack

### Frontend
- **React 19** - Modern UI library
- **React Router DOM** - Client-side routing
- **Tailwind CSS** - Utility-first CSS framework
- **Vite** - Fast build tool and dev server
- **Axios** - HTTP client for API requests
- **React Hot Toast** - Toast notifications
- **Clerk** - Authentication and user management

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **Stripe** - Payment processing
- **Cloudinary** - Image upload and management
- **Nodemailer** - Email service
- **JWT** - Authentication tokens
- **Multer** - File upload handling

## 📁 Project Structure

```
staylink/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   │   ├── hotelOwner/ # Hotel owner specific components
│   │   │   └── ...
│   │   ├── pages/          # Page components
│   │   │   ├── hotelOwner/ # Hotel owner dashboard pages
│   │   │   └── ...
│   │   ├── context/        # React context for state management
│   │   ├── assets/         # Images, icons, and static files
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
├── server/                 # Backend Node.js application
│   ├── controllers/        # Route handlers
│   ├── models/            # Database models
│   ├── routes/            # API routes
│   ├── middleware/        # Custom middleware
│   ├── configs/           # Configuration files
│   ├── server.js          # Main server file
│   └── package.json
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB database
- Clerk account for authentication
- Stripe account for payments
- Cloudinary account for image storage

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/staylink.git
   cd staylink
   ```

2. **Install dependencies**
   ```bash
   # Install server dependencies
   cd server
   npm install
   
   # Install client dependencies
   cd ../client
   npm install
   ```

3. **Environment Setup**
   
   Create a `.env` file in the `server` directory:
   ```env
   # Database
   MONGODB_URI=your_mongodb_connection_string
   
   # Authentication (Clerk)
   CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   CLERK_SECRET_KEY=your_clerk_secret_key
   CLERK_WEBHOOK_SECRET=your_clerk_webhook_secret
   
   # Payment (Stripe)
   STRIPE_SECRET_KEY=your_stripe_secret_key
   STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
   
   # Image Storage (Cloudinary)
   CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   
   # Email (Nodemailer)
   EMAIL_USER=your_email_address
   EMAIL_PASS=your_email_password
   
   # Server
   PORT=3000
   NODE_ENV=development
   ```

   Create a `.env` file in the `client` directory:
   ```env
   VITE_API_URL=http://localhost:3000
   VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
   ```

4. **Run the application**
   
   **Development mode:**
   ```bash
   # Start the server (from server directory)
   npm run server
   
   # Start the client (from client directory)
   npm run dev
   ```
   
   **Production mode:**
   ```bash
   # Build the client
   cd client
   npm run build
   
   # Start the server
   cd ../server
   npm start
   ```

## 🌐 API Endpoints

### Authentication
- `POST /api/clerk` - Clerk webhook handler
- `GET /api/user` - Get user profile
- `PUT /api/user` - Update user profile

### Hotels
- `GET /api/hotels` - Get all hotels
- `GET /api/hotels/:id` - Get hotel by ID
- `POST /api/hotels` - Create new hotel
- `PUT /api/hotels/:id` - Update hotel
- `DELETE /api/hotels/:id` - Delete hotel

### Rooms
- `GET /api/rooms` - Get all rooms
- `GET /api/rooms/:id` - Get room by ID
- `GET /api/rooms/owner` - Get rooms by hotel owner
- `POST /api/rooms` - Create new room
- `PUT /api/rooms/:id` - Update room
- `DELETE /api/rooms/:id` - Delete room
- `POST /api/rooms/toggle-availability` - Toggle room availability

### Bookings
- `GET /api/bookings` - Get all bookings
- `GET /api/bookings/user/:userId` - Get user bookings
- `GET /api/bookings/hotel/:hotelId` - Get hotel bookings
- `POST /api/bookings` - Create new booking
- `PUT /api/bookings/:id` - Update booking status
- `DELETE /api/bookings/:id` - Cancel booking

### Payments
- `POST /api/stripe` - Stripe webhook handler

## 🎨 UI Components

### Public Components
- **Hero** - Landing page hero section
- **Navbar** - Navigation header
- **Footer** - Site footer
- **HotelCard** - Hotel listing card
- **StarRating** - Rating display component
- **FeaturedDestination** - Featured locations
- **ExclusiveOffers** - Special offers section
- **Testimonial** - Customer testimonials
- **NewsLetter** - Newsletter subscription

### Hotel Owner Components
- **Dashboard** - Analytics and overview
- **AddRoom** - Room creation form
- **ListRoom** - Room management interface
- **Sidebar** - Navigation sidebar

## 🔧 Configuration

### Database Models

#### Hotel
```javascript
{
  name: String,
  address: String,
  contact: String,
  owner: String (User ID),
  city: String,
  timestamps: true
}
```

#### Room
```javascript
{
  hotel: String (Hotel ID),
  name: String, // Room name/title
  roomType: String,
  pricePerNight: Number,
  amenities: Array,
  images: [String],
  isAvailable: Boolean,
  timestamps: true
}
```

#### Booking
```javascript
{
  user: String (User ID),
  room: String (Room ID),
  hotel: String (Hotel ID),
  checkInDate: Date,
  checkOutDate: Date,
  totalPrice: Number,
  guests: Number,
  status: String (pending/confirmed/cancelled),
  paymentMethod: String,
  isPaid: Boolean,
  timestamps: true
}
```

## 🚀 Deployment

### Vercel Deployment

The project is configured for deployment on Vercel:

1. **Client Deployment**
   - Connected to Vercel with automatic builds
   - Environment variables configured in Vercel dashboard

2. **Server Deployment**
   - Serverless functions on Vercel
   - Database and external services configured

### Environment Variables for Production

Ensure all required environment variables are set in your deployment platform:
- Database connection string
- Clerk authentication keys
- Stripe payment keys
- Cloudinary image storage credentials
- Email service configuration

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the ISC License.

## 🙏 Acknowledgments

- **Clerk** for authentication services
- **Stripe** for payment processing
- **Cloudinary** for image management
- **MongoDB** for database services
- **Vercel** for hosting and deployment

## 📞 Support

For support, email support@staylink.com or create an issue in the GitHub repository.

---

**StayLink** - Your gateway to memorable stays around the world! 🌍✈️
