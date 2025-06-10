import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../redux/store';
import AuthStack from '../navigation/AuthStack';
import AppNavigator from '../navigation/Appnavigator';


const Routes: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated,
  );

  useEffect(() => {
    const initializeSession = async () => {

    };

    initializeSession();
  }, [dispatch]);

  return (
    <NavigationContainer>
        {isAuthenticated ? <AppNavigator /> : <AuthStack />}
    </NavigationContainer>
  );
};


export default Routes;