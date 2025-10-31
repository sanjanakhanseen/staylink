import React, { useEffect } from 'react'
import Title from '../../components/Title'
import { useAppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const ListRoom = () => {

    const { axios, getToken, user } = useAppContext()
    const navigate = useNavigate()
    const [rooms, setRooms] = React.useState([])

    // Fetch Rooms of the Hotel Owner
    const fetchRooms = async () => {
        try {
            const { data } = await axios.get('/api/rooms/owner', { headers: { Authorization: `Bearer ${await getToken()}` } })
            if (data.success) {
                setRooms(data.rooms)
            }
            else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.message)
        }
    }

    // Toggle Availability of the Room
    const toggleAvailability = async (roomId) => {
        const { data } = await axios.post("/api/rooms/toggle-availability", { roomId }, { headers: { Authorization: `Bearer ${await getToken()}` } })
        if (data.success) {
            toast.success(data.message)
            fetchRooms()
        } else {
            toast.error(data.message)
        }
    }

    // Delete Room
    const deleteRoom = async (roomId, roomName) => {
        if (window.confirm(`Are you sure you want to delete "${roomName}"? This action cannot be undone.`)) {
            try {
                const { data } = await axios.delete(`/api/rooms/${roomId}`, { 
                    headers: { Authorization: `Bearer ${await getToken()}` } 
                })
                if (data.success) {
                    toast.success(data.message)
                    fetchRooms()
                } else {
                    toast.error(data.message)
                }
            } catch (error) {
                toast.error(error.response?.data?.message || error.message)
            }
        }
    }

    // Navigate to edit room
    const editRoom = (roomId) => {
        navigate(`/owner/add-room/${roomId}`)
    }

    // Fetch Rooms when user is logged in
    useEffect(() => {
        if (user) {
            fetchRooms()
        }
    }, [user])

    return (
        <div>
            <Title align='left' font='outfit' title='Room Listings' subTitle='View, edit, or manage all listed rooms. Keep the information up-to-date to provide the best experience for users.' />
            <p className='text-gray-500 mt-8'>Total Rooms: {rooms.length}</p>
            {/* Table with room information and actions */}
            <div className='w-full max-w-5xl text-left border border-gray-300 rounded-lg max-h-80 overflow-y-scroll mt-3'>
                <table className='w-full' >
                    <thead className='bg-gray-50 '>
                        <tr>
                            <th className='py-3 px-4 text-gray-800 font-medium'>Room Name</th>
                            <th className='py-3 px-4 text-gray-800 font-medium'>Type</th>
                            <th className='py-3 px-4 text-gray-800 font-medium max-sm:hidden'>Amenities</th>
                            <th className='py-3 px-4 text-gray-800 font-medium'>Price / night</th>
                            <th className='py-3 px-4 text-gray-800 font-medium'>Status</th>
                            <th className='py-3 px-4 text-gray-800 font-medium text-center'>Actions</th>
                        </tr>
                    </thead>
                    <tbody className='text-sm'>
                        {
                            rooms.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className='py-8 px-4 text-center text-gray-500 border-t border-gray-300'>
                                        No rooms found. <button onClick={() => navigate('/owner/add-room')} className='text-blue-600 hover:underline'>Add your first room</button>
                                    </td>
                                </tr>
                            ) : (
                                rooms.map((item, index) => (
                                    <tr key={index}>
                                        <td className='py-3 px-4 text-gray-700 border-t border-gray-300 font-medium'>{item.name || 'Unnamed Room'}</td>
                                        <td className='py-3 px-4 text-gray-600 border-t border-gray-300'>{item.roomType}</td>
                                        <td className='py-3 px-4 text-gray-400 border-t border-gray-300 max-sm:hidden max-w-xs truncate' title={item.amenities.join(', ')}>{item.amenities.join(', ')}</td>
                                        <td className='py-3 px-4 text-gray-600 border-t border-gray-300'>${item.pricePerNight}</td>
                                        <td className='py-3 px-4 border-t border-gray-300'>
                                            <span className={`px-2 py-1 rounded-full text-xs ${item.isAvailable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                {item.isAvailable ? 'Available' : 'Unavailable'}
                                            </span>
                                        </td>
                                        <td className='py-3 px-4 border-t border-gray-300'>
                                            <div className='flex items-center justify-center gap-2'>
                                                {/* Toggle Availability */}
                                                <label className="relative inline-flex items-center cursor-pointer">
                                                    <input type="checkbox" className="sr-only peer" onChange={() => toggleAvailability(item._id)} checked={item.isAvailable} />
                                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                                </label>
                                                
                                                {/* Edit Button */}
                                                <button 
                                                    onClick={() => editRoom(item._id)}
                                                    className='bg-blue-500 text-white px-3 py-1 rounded text-xs hover:bg-blue-600 transition-colors'
                                                    title='Edit Room'
                                                >
                                                    Edit
                                                </button>
                                                
                                                {/* Delete Button */}
                                                <button 
                                                    onClick={() => deleteRoom(item._id, item.name || 'Unnamed Room')}
                                                    className='bg-red-500 text-white px-3 py-1 rounded text-xs hover:bg-red-600 transition-colors'
                                                    title='Delete Room'
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )
                        }
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export default ListRoom