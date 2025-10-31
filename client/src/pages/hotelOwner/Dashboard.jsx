import React, { useEffect, useState } from 'react'
import { assets } from '../../assets/assets'
import Title from '../../components/Title';
import { useAppContext } from '../../context/AppContext';

const Dashboard = () => {

    const { currency, user, getToken, toast, axios } = useAppContext();

    const [dashboardData, setDashboardData] = useState({
        bookings: [],
        totalBookings: 0,
        totalRevenue: 0,
    });
    const [loading, setLoading] = useState(false);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            const { data } = await axios.get('/api/bookings/hotel', { headers: { Authorization: `Bearer ${await getToken()}` } })
            if (data.success) {
                console.log('Dashboard data received:', data.dashboardData);
                console.log('Bookings with status:', data.dashboardData?.bookings?.map(b => ({ 
                    id: b._id, 
                    status: b.status, 
                    isPaid: b.isPaid,
                    user: b.user?.username 
                })));
                setDashboardData(data.dashboardData || { bookings: [], totalBookings: 0, totalRevenue: 0 })
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            console.error('Dashboard fetch error:', error);
            toast.error(error.response?.data?.message || error.message)
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (user) {
            fetchDashboardData();
        }
    }, [user]);

    // Refresh data every 10 seconds to catch payment updates and cancellations
    useEffect(() => {
        if (user) {
            const interval = setInterval(() => {
                fetchDashboardData();
            }, 10000); // 10 seconds for faster updates

            return () => clearInterval(interval);
        }
    }, [user]);

    // Add window focus listener to refresh data when user returns to tab
    useEffect(() => {
        const handleFocus = () => {
            if (user) {
                fetchDashboardData();
            }
        };
        
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, [user]);

    return (
        <div>
            <div className='flex justify-between items-center mb-4'>
                <Title align='left' font='outfit' title='Dashboard' subTitle='Monitor your room listings, track bookings and analyze revenue—all in one place. Stay updated with real-time insights to ensure smooth operations.' />
                <button 
                    onClick={() => {
                        console.log('🔄 Manual dashboard refresh triggered');
                        fetchDashboardData();
                    }}
                    className='bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors'
                >
                    Refresh Data
                </button>
            </div>
            <div className='flex gap-4 my-8'>
                <div className='bg-primary/3 border border-primary/10 rounded flex p-4 pr-8'>
                    <img className='max-sm:hidden h-10' src={assets.totalBookingIcon} alt="" />
                    <div className='flex flex-col sm:ml-4 font-medium'>
                        <p className='text-blue-500 text-lg'>Total Bookings</p>
                        <p className='text-neutral-400 text-base'>{ dashboardData.totalBookings }</p>
                    </div>
                </div>
                <div className='bg-primary/3 border border-primary/10 rounded flex p-4 pr-8'>
                    <img className='max-sm:hidden h-10' src={assets.totalRevenueIcon} alt="" />
                    <div className='flex flex-col sm:ml-4 font-medium'>
                        <p className='text-blue-500 text-lg'>Total Revenue</p>
                        <p className='text-neutral-400 text-base'>{currency} { dashboardData.totalRevenue }</p>
                    </div>
                </div>
            </div>

            <h2 className='text-xl text-blue-950/70 font-medium mb-5'>Recent Bookings</h2>
            {/* Table with heads User Name, Room Name, Amount Paid, Payment Status */}
            <div className='w-full max-w-3xl text-left border border-gray-300 rounded-lg max-h-80 overflow-y-scroll'>
                {loading ? (
                    <div className='flex items-center justify-center py-8'>
                        <div className='text-center'>
                            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2'></div>
                            <p className='text-gray-600'>Loading bookings...</p>
                        </div>
                    </div>
                ) : (
                    <table className='w-full' >
                        <thead className='bg-gray-50'>
                            <tr>
                                <th className='py-3 px-4 text-gray-800 font-medium'>User Name</th>
                                <th className='py-3 px-4 text-gray-800 font-medium max-sm:hidden'>Room Name</th>
                                <th className='py-3 px-4 text-gray-800 font-medium text-center'>Total Amount</th>
                                <th className='py-3 px-4 text-gray-800 font-medium text-center'>Booking Status</th>
                            </tr>
                        </thead>
                        <tbody className='text-sm'>
                            {
                                dashboardData.bookings && dashboardData.bookings.length > 0 ? (
                                    dashboardData.bookings.map((item, index) => (
                                        <tr key={index}>
                                            <td className='py-3 px-4 text-gray-700 border-t border-gray-300'>
                                                {item.user?.username || 'Unknown User'}
                                            </td>
                                            <td className='py-3 px-4 text-gray-400 border-t border-gray-300 max-sm:hidden'>
                                                {item.room?.name || item.room?.roomType || 'Room Deleted'}
                                            </td>
                                            <td className='py-3 px-4 text-gray-400 border-t border-gray-300 text-center'>
                                                {currency} {item.totalPrice || 0}
                                            </td>
                                            <td className='py-3 px-4 border-t border-gray-300 flex'>
                                                {(() => {
                                                    const status = item.status;
                                                    const isPaid = item.isPaid;
                                                    console.log(`🔍 Booking ${item._id}: status="${status}", isPaid=${isPaid}`);
                                                    
                                                    let buttonClass, buttonText;
                                                    
                                                    if (status === 'cancelled') {
                                                        buttonClass = "bg-red-200 text-red-600";
                                                        buttonText = "Cancelled";
                                                    } else if (status === 'completed') {
                                                        buttonClass = "bg-green-200 text-green-600";
                                                        buttonText = "Completed";
                                                    } else if (isPaid) {
                                                        buttonClass = "bg-green-200 text-green-600";
                                                        buttonText = "Paid";
                                                    } else {
                                                        buttonClass = "bg-amber-200 text-yellow-600";
                                                        buttonText = "Pending";
                                                    }
                                                    
                                                    return (
                                                        <button className={`py-1 px-3 text-xs rounded-full mx-auto ${buttonClass}`}>
                                                            {buttonText}
                                                        </button>
                                                    );
                                                })()}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" className='py-8 px-4 text-center text-gray-500 border-t border-gray-300'>
                                            No bookings found
                                        </td>
                                    </tr>
                                )
                            }
                        </tbody>
                    </table>
                )}
            </div>

        </div>
    )
}

export default Dashboard
