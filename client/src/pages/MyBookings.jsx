import React, { useEffect, useState } from 'react'
import Title from '../components/Title'
import { assets } from '../assets/assets'
import { useAppContext } from '../context/AppContext'
import toast from 'react-hot-toast'

const MyBookings = () => {

    const { axios, getToken, user } = useAppContext();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchUserBookings = async () => {
        setLoading(true);
        try {
            const { data } = await axios.get('/api/bookings/user', { headers: { Authorization: `Bearer ${await getToken()}` } })
            if (data.success) {
                console.log('User bookings received:', data.bookings);
                // Filter out bookings with null room data (deleted rooms)
                const validBookings = data.bookings.filter(booking => booking.room !== null && booking.hotel !== null);
                setBookings(validBookings);
            }
            else {
                toast.error(data.message)
            }
        } catch (error) {
            console.error('Error fetching user bookings:', error);
            toast.error(error.response?.data?.message || error.message)
        } finally {
            setLoading(false);
        }
    }

    const handlePayment = async (bookingId) => {
        try {
            const { data } = await axios.post('/api/bookings/stripe-payment', { bookingId }, { headers: { Authorization: `Bearer ${await getToken()}` } })
            if (data.success) {
                window.location.href = data.url
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.message)
        }
    }

    const handleCancelBooking = async (bookingId) => {
        try {
            // Show confirmation dialog
            const confirmed = window.confirm('Are you sure you want to cancel this booking? This action cannot be undone.');
            if (!confirmed) return;

            console.log('🚀 Attempting to cancel booking:', bookingId);
            console.log('📡 Using endpoint: /api/bookings/confirm-payment with action=cancel');

            let data;
            
            // Try the workaround endpoint first
            try {
                data = await axios.post('/api/bookings/confirm-payment', { bookingId, action: 'cancel' }, { headers: { Authorization: `Bearer ${await getToken()}` } });
                console.log('✅ Cancel booking response (workaround):', data.data);
            } catch (workaroundError) {
                console.log('⚠️ Workaround endpoint failed, trying direct cancel endpoint...');
                console.log('⚠️ Workaround error:', workaroundError.response?.data);
                
                // Fallback to direct cancel endpoint
                try {
                    data = await axios.put(`/api/bookings/cancel/${bookingId}`, {}, { headers: { Authorization: `Bearer ${await getToken()}` } });
                    console.log('✅ Cancel booking response (direct):', data.data);
                } catch (directError) {
                    console.log('❌ Both endpoints failed');
                    throw directError;
                }
            }
            
            if (data.data.success) {
                toast.success('Booking cancelled successfully!');
                // Refresh the bookings list
                fetchUserBookings();
            } else {
                console.error('❌ Cancel booking failed:', data.data.message);
                toast.error(data.data.message)
            }
        } catch (error) {
            console.error('❌ Cancel booking error:', error);
            console.error('❌ Error response:', error.response?.data);
            console.error('❌ Error status:', error.response?.status);
            toast.error(error.response?.data?.message || error.message)
        }
    }

    useEffect(() => {
        if (user) {
            fetchUserBookings();
        }
    }, [user]);

    return (
        <div className='py-28 md:pb-35 md:pt-32 px-4 md:px-16 lg:px-24 xl:px-32'>
            <Title title='My Bookings' subTitle='Easily manage your past, current, and upcoming hotel reservations in one place. Plan your trips seamlessly with just a few clicks' align='left' />
            <div className="max-w-6xl mt-8 w-full text-gray-800">
                <div className="hidden md:grid md:grid-cols-[3fr_2fr_1fr] w-full border-b border-gray-300 font-medium text-base py-3">
                    <div className="w-1/3">Hotels</div>
                    <div className="w-1/3">Date & Timings</div>
                    <div className="w-1/3">Payment</div>
                </div>

                {loading ? (
                    <div className='flex items-center justify-center py-12'>
                        <div className='text-center'>
                            <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4'></div>
                            <p className='text-gray-600'>Loading your bookings...</p>
                        </div>
                    </div>
                ) : bookings.length === 0 ? (
                    <div className='text-center py-12'>
                        <div className='text-gray-500 text-lg mb-4'>No bookings found</div>
                        <p className='text-gray-400'>You haven't made any bookings yet.</p>
                    </div>
                ) : (
                    bookings.map((booking) => (
                        <div key={booking._id} className="grid grid-cols-1 md:grid-cols-[3fr_2fr_1fr] w-full border-b border-gray-300 py-6 first:border-t">
                            <div className="flex flex-col md:flex-row">
                                <img 
                                    className="min-md:w-44 rounded shadow object-cover" 
                                    src={booking.room?.images?.[0] || assets.roomImg1} 
                                    alt="hotel-img" 
                                />
                                <div className="flex flex-col gap-1.5 max-md:mt-3 min-md:ml-4">
                                    <p className="font-playfair text-2xl">
                                        {booking.hotel?.name || 'Unknown Hotel'}
                                        <span className="font-inter text-sm"> ({booking.room?.name || booking.room?.roomType || 'Room Deleted'})</span>
                                    </p>
                                    <div className="flex items-center gap-1 text-sm text-gray-500">
                                        <img src={assets.locationIcon} alt="location-icon" />
                                        <span>{booking.hotel?.address || 'Address not available'}</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-sm text-gray-500">
                                        <img src={assets.guestsIcon} alt="guests-icon" />
                                        <span>Guests: {booking.guests || 0}</span>
                                    </div>
                                    <p className="text-base">Total: ${booking.totalPrice || 0}</p>
                                </div>
                            </div>

                            <div className="flex flex-row md:items-center md:gap-12 mt-3 gap-8">
                                <div>
                                    <p>Check-In:</p>
                                    <p className="text-gray-500 text-sm">
                                        {booking.checkInDate ? new Date(booking.checkInDate).toDateString() : 'Date not available'}
                                    </p>
                                </div>
                                <div>
                                    <p>Check-Out:</p>
                                    <p className="text-gray-500 text-sm">
                                        {booking.checkOutDate ? new Date(booking.checkOutDate).toDateString() : 'Date not available'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col items-start justify-center pt-3">
                                <div className="flex items-center gap-2">
                                    <div className={`h-3 w-3 rounded-full ${
                                        booking.status === 'cancelled' ? "bg-gray-500" : 
                                        booking.isPaid ? "bg-green-500" : "bg-red-500"
                                    }`}></div>
                                    <p className={`text-sm ${
                                        booking.status === 'cancelled' ? "text-gray-500" :
                                        booking.isPaid ? "text-green-500" : "text-red-500"
                                    }`}>
                                        {booking.status === 'cancelled' ? "Cancelled" : 
                                         booking.isPaid ? "Paid" : "Unpaid"}
                                    </p>
                                </div>
                                <div className="flex gap-2 mt-4">
                                    {!booking.isPaid && booking.status !== 'cancelled' && (
                                        <button 
                                            onClick={()=> handlePayment(booking._id)} 
                                            className="px-4 py-1.5 text-xs border border-gray-400 rounded-full hover:bg-gray-50 transition-all cursor-pointer"
                                        >
                                            Pay Now
                                        </button>
                                    )}
                                    {booking.status !== 'cancelled' && booking.status !== 'completed' && (
                                        <button 
                                            onClick={()=> handleCancelBooking(booking._id)} 
                                            className="px-4 py-1.5 text-xs border border-red-400 text-red-600 rounded-full hover:bg-red-50 transition-all cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}

export default MyBookings