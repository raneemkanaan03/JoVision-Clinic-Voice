
import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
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
  const [isLoading, setIsLoading] = useState(true);

  const loadPatients = async () => {
    try {
      setIsLoading(true);

      const keys = await AsyncStorage.getAllKeys();

      const recordKeys = keys.filter(key =>
        key.startsWith('record_'),
      );

      const values = await Promise.all(
        recordKeys.map(key => AsyncStorage.getItem(key)),
      );

      const records: Patient[] = [];

      values.forEach(value => {
        if (value) {
          try {
            const patient = JSON.parse(value);

            if (
              patient &&
              patient.id &&
              patient.name &&
              patient.timestamp
            ) {
              records.push(patient as Patient);
            }
          } catch (error) {
            console.log('Invalid patient record:', error);
          }
        }
      });

      records.sort(
        (a, b) => b.timestamp - a.timestamp,
      );

      setPatients(records);

    } catch (error) {
      console.log('LOAD RECORDS ERROR:', error);

      Alert.alert(
        'Error',
        'Could not load patient records',
      );

    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPatients();
    }, []),
  );

  const renderPatient = ({item}: {item: Patient}) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        navigation.navigate('PatientDetails', {
          patient: item,
        })
      }>

      <Text style={styles.name}>
        {item.name}
      </Text>

      <Text style={styles.info}>
        Age: {item.age || 'Not provided'}
      </Text>

      <Text style={styles.info}>
        Complaint: {item.complaint || 'Not provided'}
      </Text>

      <Text style={styles.info}>
        Date: {new Date(item.timestamp).toLocaleString()}
      </Text>

      <Text style={styles.link}>
        View Details
      </Text>

    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>

      <Text style={styles.title}>
        Patient Records
      </Text>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator
            size="large"
            color="#2196F3"
          />

          <Text style={styles.empty}>
            Loading patient records...
          </Text>
        </View>
      ) : (
        <FlatList
          data={patients}
          keyExtractor={item => item.id}
          renderItem={renderPatient}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            patients.length === 0
              ? styles.emptyContainer
              : undefined
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              No patient records found.
            </Text>
          }
        />
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={() =>
          navigation.navigate('PatientForm')
        }>

        <Text style={styles.buttonText}>
          Add New Patient
        </Text>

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
    marginTop: 20,
    fontSize: 16,
    color: '#777777',
  },

  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
