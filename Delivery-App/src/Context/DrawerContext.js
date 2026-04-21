import React, {createContext, useContext} from 'react';

const DrawerContext = createContext(null);

export const useDrawer = () => {
  const context = useContext(DrawerContext);
  if (!context) {
    throw new Error('useDrawer must be used within DrawerProvider');
  }
  return context;
};

export const DrawerProvider = ({children, openDrawer}) => {
  return (
    <DrawerContext.Provider value={{openDrawer}}>
      {children}
    </DrawerContext.Provider>
  );
};

