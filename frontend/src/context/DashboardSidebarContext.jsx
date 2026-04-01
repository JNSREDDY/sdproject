import { createContext, useContext, useState } from "react";

// Context that Dashboard populates and Sidebar reads
const DashboardSidebarContext = createContext(null);

export function DashboardSidebarProvider({ children }) {
    const [sidebarExtras, setSidebarExtras] = useState(null);
    return (
        <DashboardSidebarContext.Provider value={{ sidebarExtras, setSidebarExtras }}>
            {children}
        </DashboardSidebarContext.Provider>
    );
}

export function useDashboardSidebar() {
    return useContext(DashboardSidebarContext);
}
