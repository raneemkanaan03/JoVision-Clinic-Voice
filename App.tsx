
import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import PatientForm from './screens/PatientForm';
import Records from './screens/Records';
import PatientDetails from './screens/PatientDetails';

const Stack = createNativeStackNavigator();

function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="PatientForm">
        <Stack.Screen
          name="PatientForm"
          component={PatientForm}
          options={{title: 'Clinic Voice Form'}}
        />
        <Stack.Screen
          name="Records"
          component={Records}
          options={{title: 'Patient Records'}}
        />
        <Stack.Screen
          name="PatientDetails"
          component={PatientDetails}
          options={{title: 'Patient Details'}}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;

