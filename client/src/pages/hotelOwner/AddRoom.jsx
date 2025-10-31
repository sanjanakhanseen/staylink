import React, { useState, useEffect } from 'react'
import { assets } from '../../assets/assets'
import Title from '../../components/Title'
import toast from 'react-hot-toast'
import { useAppContext } from '../../context/AppContext'
import { useParams, useNavigate } from 'react-router-dom'

const AddRoom = () => {

    const { axios, getToken } = useAppContext()
    const { id } = useParams()
    const navigate = useNavigate()
    const isEditMode = !!id

    const [images, setImages] = useState({ 1: null, 2: null, 3: null, 4: null })
    const [existingImages, setExistingImages] = useState([])
    const [loading, setLoading] = useState(false);

    const [inputs, setInputs] = useState({
        name: '',
        roomType: '',
        pricePerNight: 0,
        amenities: {
            'Free WiFi': false,
            'Free Breakfast': false,
            'Room Service': false,
            'Mountain View': false,
            'Pool Access': false
        }
    })

    // Fetch room data for editing
    useEffect(() => {
        const fetchRoomData = async () => {
            if (isEditMode) {
                try {
                    setLoading(true)
                    const { data } = await axios.get(`/api/rooms/${id}`, { 
                        headers: { Authorization: `Bearer ${await getToken()}` } 
                    })
                    
                    if (data.success) {
                        const room = data.room
                        setInputs({
                            name: room.name || '',
                            roomType: room.roomType || '',
                            pricePerNight: room.pricePerNight || 0,
                            amenities: {
                                'Free WiFi': room.amenities.includes('Free WiFi'),
                                'Free Breakfast': room.amenities.includes('Free Breakfast'),
                                'Room Service': room.amenities.includes('Room Service'),
                                'Mountain View': room.amenities.includes('Mountain View'),
                                'Pool Access': room.amenities.includes('Pool Access')
                            }
                        })
                        setExistingImages(room.images || [])
                    } else {
                        toast.error(data.message)
                        navigate('/owner/list-room')
                    }
                } catch (error) {
                    toast.error(error.message)
                    navigate('/owner/list-room')
                } finally {
                    setLoading(false)
                }
            }
        }
        fetchRoomData()
    }, [id, isEditMode, axios, getToken, navigate])

    const onSubmitHandler = async (e) => {
        e.preventDefault()
        // Check if all inputs are filled
        if (!inputs.name || !inputs.roomType || !inputs.pricePerNight) {
            toast.error("Please fill in all the required details")
            return;
        }
        
        // For new rooms, check if images are uploaded
        if (!isEditMode && !Object.values(images).some(image => image)) {
            toast.error("Please upload at least one image")
            return;
        }
        
        setLoading(true);
        try {
            const formData = new FormData()
            formData.append('name', inputs.name)
            formData.append('roomType', inputs.roomType)
            formData.append('pricePerNight', inputs.pricePerNight)
            
            // Converting Amenities to Array & keeping only enabled Amenities
            const amenities = Object.keys(inputs.amenities).filter(key => inputs.amenities[key])
            formData.append('amenities', JSON.stringify(amenities))

            // Adding Images to FormData (only new images)
            Object.keys(images).forEach((key) => {
                images[key] && formData.append('images', images[key])
            })

            let response
            if (isEditMode) {
                response = await axios.put(`/api/rooms/${id}`, formData, { 
                    headers: { Authorization: `Bearer ${await getToken()}` } 
                })
            } else {
                response = await axios.post('/api/rooms/', formData, { 
                    headers: { Authorization: `Bearer ${await getToken()}` } 
                })
            }

            const { data } = response

            if (data.success) {
                toast.success(data.message)
                if (isEditMode) {
                    navigate('/owner/list-room')
                } else {
                    setInputs({
                        name: '',
                        roomType: '',
                        pricePerNight: 0,
                        amenities: {
                            'Free WiFi': false,
                            'Free Breakfast': false,
                            'Room Service': false,
                            'Mountain View': false,
                            'Pool Access': false
                        }
                    })
                    setImages({ 1: null, 2: null, 3: null, 4: null })
                }
            } else {
                toast.error(data.message)
            }

        } catch (error) {
            toast.error(error.message)
        } finally {
            setLoading(false);
        }
    }

    return (
        <form onSubmit={onSubmitHandler}>
            <Title align='left' font='outfit' title={isEditMode ? 'Edit Room' : 'Add Room'} subTitle='Fill in the details carefully and accurate room details, pricing, and amenities, to enhance the user booking experience.' />
            
            {/* Room Name Field */}
            <div className='w-full max-w-md mt-4'>
                <p className='text-gray-800'>Room Name</p>
                <input 
                    type="text" 
                    placeholder='Enter room name' 
                    className='border border-gray-300 mt-1 rounded p-2 w-full' 
                    value={inputs.name} 
                    onChange={(e) => setInputs({ ...inputs, name: e.target.value })} 
                    required
                />
            </div>

            {/* Upload Area For Images */}
            <p className='text-gray-800 mt-10'>Images {isEditMode && <span className='text-sm text-gray-500'>(Upload new images to replace existing ones)</span>}</p>
            
            {/* Show existing images in edit mode */}
            {isEditMode && existingImages.length > 0 && (
                <div className='mb-4'>
                    <p className='text-sm text-gray-600 mb-2'>Current Images:</p>
                    <div className='flex gap-4 flex-wrap'>
                        {existingImages.map((image, index) => (
                            <img key={index} src={image} alt={`Existing ${index + 1}`} className='w-20 h-20 object-cover rounded border' />
                        ))}
                    </div>
                </div>
            )}
            
            <div className='grid grid-cols-2 sm:flex gap-4 my-2 flex-wrap'>
                {Object.keys(images).map((key) => (
                    <label key={key} htmlFor={`roomImage${key}`}>
                        <img className='max-h-13 cursor-pointer opacity-80' src={images[key] ? URL.createObjectURL(images[key]) : assets.uploadArea} alt="" />
                        <input type="file" accept='image/*' id={`roomImage${key}`} hidden
                            onChange={e => setImages({ ...images, [key]: e.target.files[0] })} />
                    </label>
                ))}
            </div>

            <div className='w-full flex max-sm:flex-col sm:gap-4 mt-4'>

                <div className='flex-1 max-w-48'>
                    <p className='text-gray-800 mt-4'>Room Type</p>
                    <select className='border opacity-70 border-gray-300 mt-1 rounded p-2 w-full' value={inputs.roomType} onChange={(e) => setInputs({ ...inputs, roomType: e.target.value })}>
                        <option value=''>Select Room Type</option>
                        <option value='Single Bed'>Single Bed</option>
                        <option value='Double Bed'>Double Bed</option>
                        <option value='Luxury Room'>Luxury Room</option>
                        <option value='Family Suite'>Family Suite</option>
                    </select>
                </div>

                <div>
                    <p className='mt-4 text-gray-800'>Price <span className='text-xs'>/night</span></p>
                    <input type="number" placeholder='0' className='border border-gray-300 mt-1 rounded p-2 w-24' value={inputs.pricePerNight} onChange={(e) => setInputs({ ...inputs, pricePerNight: e.target.value })} />
                </div>

            </div>

            <p className='text-gray-800 mt-4'>Amenities</p>
            <div className='flex flex-col flex-wrap mt-1 text-gray-400 max-w-sm'>
                {Object.keys(inputs.amenities).map((amenity, index) => (
                    <div key={index}>
                        <input type='checkbox' id={`amenities${index + 1}`} checked={inputs.amenities[amenity]}
                            onChange={() => setInputs({ ...inputs, amenities: { ...inputs.amenities, [amenity]: !inputs.amenities[amenity] } })}
                        />
                        <label htmlFor={`amenities${index + 1}`}> {amenity} </label>
                    </div>
                ))}
            </div>

            <button className='bg-primary text-white px-8 py-2 rounded mt-8 cursor-pointer' disabled={loading}>
                {loading ? (isEditMode ? "Updating..." : "Adding...") : (isEditMode ? "Update Room" : "Add Room")}
            </button>
        </form>
    )
}

export default AddRoom
