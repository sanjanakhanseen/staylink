import React, { useEffect, useState } from 'react'
import Navbar from '../../components/hotelOwner/Navbar'
import Sidebar from '../../components/hotelOwner/Sidebar'
import { Outlet } from 'react-router-dom'
import { useAppContext } from '../../context/AppContext'
import { useAuth, useUser } from '@clerk/clerk-react'
import toast from 'react-hot-toast'

const Layout = () => {

    const { isOwner, isUserLoading, navigate } = useAppContext()
    const { isSignedIn, isLoaded } = useAuth()
    const { user } = useUser()

    useEffect(() => {
        const checkAuthAndRole = async () => {
            console.log('Layout checkAuthAndRole:', {
                isLoaded,
                isSignedIn,
                user: !!user,
                isOwner,
                isUserLoading
            })
            
            // Wait for Clerk to load
            if (!isLoaded) {
                console.log('Clerk not loaded yet')
                return
            }
            
            // Check if user is signed in
            if (!isSignedIn || !user) {
                console.log('User not signed in')
                toast.error('Please sign in to access this page')
                navigate('/')
                return
            }
            
            // Wait for user data to load
            if (isUserLoading) {
                console.log('User data still loading')
                return
            }
            
            // Check if user is an owner
            if (!isOwner) {
                console.log('User is not an owner')
                toast.error('Access denied. Only hotel owners can access this page.')
                navigate('/')
                return
            }
            
            console.log('All checks passed, user can access owner area')
        }

        checkAuthAndRole()
    }, [isLoaded, isSignedIn, user, isOwner, isUserLoading, navigate])

    // Show loading state while checking authentication
    if (!isLoaded || isUserLoading) {
        return (
            <div className='flex flex-col h-screen'>
                <Navbar />
                <div className='flex h-full items-center justify-center'>
                    <div className='text-center'>
                        <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4'></div>
                        <p className='text-gray-600'>Loading...</p>
                    </div>
                </div>
            </div>
        )
    }

    // If not signed in or not owner, don't render the layout
    if (!isSignedIn || !user || !isOwner) {
        return null
    }

    return (
        <div className='flex flex-col h-screen'>
            <Navbar />
            <div className='flex h-full'>
                <Sidebar />
                <div className='flex-1 p-4 pt-10 md:px-10 h-full'>
                    <Outlet />
                </div>
            </div>
        </div>
    )
}

export default Layout