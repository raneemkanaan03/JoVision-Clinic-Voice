
import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useFocusEffect} from '@react-navigation/native';

interface Patient {
  id: string;
  name: string;
  age: string;
  complaint: string;
  diagnosis: string;
  prescription: string;
  notes: string;
  timestamp: number;
}

function Records({navigation}: any) {
  const [patients, setPatients] = useState<Patient[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadPatients = async () => {
        try {
          const keys = await AsyncStorage.getAllKeys();

          const recordKeys = keys.filter(key =>
            key.startsWith('record_'),
          );

          const values = await Promise.all(
            recordKeys.map(key => AsyncStorage.getItem(key)),
          );

          const records: Patient[] = values
            .filter((value): value is string => value !== null)
            .map(value => JSON.parse(value) as Patient)
            .sort((a, b) => b.timestamp - a.timestamp);

          if (active) {
            setPatients(records);
          }
        } catch (error) {
          Alert.alert('Error', 'Could not load patient records');
        }
      };

      loadPatients();

      return () => {
        active = false;
      };
    }, []),
  );

  const renderPatient = ({item}: {item: Patient}) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        navigation.navigate('PatientDetails', {patient: item})
      }>
      <Text style={styles.name}>{item.name}</Text>

      <Text style={styles.info}>
        Age: {item.age || 'Not provided'}
      </Text>

      <Text style={styles.info}>
        Complaint: {item.complaint}
      </Text>

      <Text style={styles.info}>
        Date: {new Date(item.timestamp).toLocaleString()}
      </Text>

      <Text style={styles.link}>View Details</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Patient Records</Text>

      <FlatList
        data={patients}
        keyExtractor={item => item.id}
        renderItem={renderPatient}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No patient records found.
          </Text>
        }
      />

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('PatientForm')}>
        <Text style={styles.buttonText}>Add New Patient</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 15,
    backgroundColor: '#F4F7FA',
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#174568',
    textAlign: 'center',
    marginBottom: 20,
  },
  card: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
    elevation: 2,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#174568',
    marginBottom: 8,
  },
  info: {
    fontSize: 15,
    marginBottom: 5,
    color: '#333333',
  },
  link: {
    color: '#2196F3',
    marginTop: 8,
    fontWeight: 'bold',
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
    color: '#777777',
  },
  button: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 10,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default Records;
