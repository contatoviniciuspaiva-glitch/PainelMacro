import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { HomeView } from '../components/Home/HomeView';
import { MarketPanoramaView } from '../components/Panorama/MarketPanoramaView';
import { EconomyView } from '../components/Economy/EconomyView';
import { CalendarView } from '../components/Calendar/CalendarView';

interface AppRoutesProps {
    setActiveTab: (tab: string) => void;
}

export const AppRoutes: React.FC<AppRoutesProps> = ({ setActiveTab }) => {
    return (
        <Routes>
            <Route path="/" element={<HomeView />} />
            <Route path="/panorama" element={<MarketPanoramaView setActiveTab={setActiveTab} />} />
            <Route path="/economy" element={<EconomyView />} />
            <Route path="/calendar" element={<CalendarView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
};
