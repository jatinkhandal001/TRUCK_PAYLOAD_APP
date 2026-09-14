import { createContext, useContext } from "react";
import useTrucks from "../hooks/useTrucks";

const TruckContext = createContext(null);

export function TruckProvider({ children }) {
  const truckState = useTrucks();

  return (
    <TruckContext.Provider value={truckState}>
      {children}
    </TruckContext.Provider>
  );
}

export function useTruckContext() {
  const context = useContext(TruckContext);
  if (!context) {
    throw new Error("useTruckContext must be used within a TruckProvider");
  }
  return context;
}
