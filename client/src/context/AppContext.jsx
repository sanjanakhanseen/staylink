import { useAuth, useUser } from "@clerk/clerk-react";
import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from 'react-hot-toast'
import { useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";

// Set the backend URL - use environment variable if available, otherwise use the deployed backend URL
axios.defaults.baseURL = import.meta.env.VITE_BACKEND_URL || 'https://staylink-omega.vercel.app';

const AppContext = createContext();

export const AppProvider = ({ children }) => {

    const currency = import.meta.env.VITE_CURRENCY || "$";
    const navigate = useNavigate();
    const { user } = useUser();
    const { getToken } = useAuth()

    const [isOwner, setIsOwner] = useState(false);
    const [isUserLoading, setIsUserLoading] = useState(true);
    const [showHotelReg, setShowHotelReg] = useState(false);
    const [rooms, setRooms] = useState([]);
    const [hotels, setHotels] = useState([]);
    const [searchedCities, setSearchedCities] = useState([]); // max 3 recent searched cities

    const facilityIcons = {
        "Free WiFi": assets.freeWifiIcon,
        "Free Breakfast": assets.freeBreakfastIcon,
        "Room Service": assets.roomServiceIcon,
        "Mountain View": assets.mountainIcon,
        "Pool Access": assets.poolIcon,
    };

    const fetchUser = async () => {
        setIsUserLoading(true)
        try {
            const token = await getToken()
            if (!token) {
                console.log('No token available')
                setIsOwner(false)
                setIsUserLoading(false)
                return
            }
            
            const { data } = await axios.get('/api/user', { headers: { Authorization: `Bearer ${token}` } })
            console.log('🔍 API Response:', data) // Debug log
            if (data.success) {
                console.log('User role:', data.role)
                const isOwnerRole = data.role === "hotelOwner";
                console.log('Setting isOwner to:', isOwnerRole) // Debug log
                setIsOwner(isOwnerRole);
                setSearchedCities(data.recentSearchedCities || [])
            } else {
                console.log('Failed to fetch user:', data.message)
                setIsOwner(false)
                // Retry Fetching User Details after 2 seconds
                // Useful when user creates account using email & password
                setTimeout(() => {
                    fetchUser();
                }, 2000);
            }
        } catch (error) {
            console.error('Error fetching user:', error)
            setIsOwner(false)
            // Don't show error toast for authentication issues to avoid spam
            if (error.response?.status !== 401) {
                toast.error(error.message)
            }
        } finally {
            setIsUserLoading(false)
        }
    }

    const fetchRooms = async () => {
        try {
            const { data } = await axios.get('/api/rooms')
            if (data.success) {
                setRooms(data.rooms)
            }
            else {
                toast.error(data.message)
            }
        } catch (error) {
            console.error('Error fetching rooms:', error)
            toast.error(error.message)
        }
    }

    const fetchHotels = async () => {
        try {
            const { data } = await axios.get('/api/hotels')
            if (data.success) {
                setHotels(data.hotels)
            }
            else {
                console.log('Failed to fetch hotels:', data.message)
                toast.error(data.message)
            }
        } catch (error) {
            console.error('Error fetching hotels:', error)
            toast.error(error.message)
        }
    }

    useEffect(() => {
        console.log('AppContext user effect:', { user: !!user, userId: user?.id })
        if (user) {
            fetchUser();
        } else {
            setIsOwner(false)
            setIsUserLoading(false)
        }
    }, [user]);

    useEffect(() => {
        fetchRooms();
        fetchHotels();
    }, []);

    const value = {
        currency, navigate,
        user, getToken,
        isOwner, setIsOwner,
        isUserLoading,
        axios,
        showHotelReg, setShowHotelReg,
        facilityIcons,
        rooms, setRooms,
        hotels, setHotels,
        searchedCities, setSearchedCities,
        fetchUser // Export fetchUser function so other components can refresh user data
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );

};

export const useAppContext = () => useContext(AppContext);