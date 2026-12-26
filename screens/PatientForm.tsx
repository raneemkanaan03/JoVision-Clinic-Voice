
import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  ScrollView,
  Alert,
  PermissionsAndroid,
  Platform,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import Sound from 'react-native-nitro-sound';

const API_URL = 'http://10.0.2.2:5000';

function PatientForm({navigation}: any) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [complaint, setComplaint] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState('');
  const [notes, setNotes] = useState('');

  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const requestMicrophonePermission = async () => {
    if (Platform.OS !== 'android') {
      return true;
    }

    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: 'Microphone Permission',
        message: 'This app needs microphone access to record audio.',
        buttonPositive: 'Allow',
        buttonNegative: 'Cancel',
      },
    );

    return result === PermissionsAndroid.RESULTS.GRANTED;
  };

  // Start recording
  const startRecording = async () => {
    try {
      const permission = await requestMicrophonePermission();

      if (!permission) {
        Alert.alert(
          'Permission denied',
          'Microphone permission is required',
        );
        return;
      }

      console.log('Starting audio recording...');

      await Sound.startRecorder();

      setIsRecording(true);

      console.log('Recording started successfully');

    } catch (error: any) {
      console.log('START RECORDING ERROR:', error);

      Alert.alert(
        'Recording Error',
        error.message || 'Could not start recording',
      );
    }
  };

  // Stop recording and send audio to Flask
  const stopRecording = async () => {
    if (!isRecording) {
      return;
    }

    try {
      setIsLoading(true);

      console.log('Stopping audio recording...');

      const audioPath = await Sound.stopRecorder();

      setIsRecording(false);

      Sound.removeRecordBackListener();

      console.log('Audio path:', audioPath);

      if (
        !audioPath ||
        audioPath === 'recorder already stopped'
      ) {
        throw new Error('Recording file was not created');
      }

      const audioUri = audioPath.startsWith('file://')
        ? audioPath
        : `file://${audioPath}`;

      const formData = new FormData();

      formData.append('audio', {
        uri: audioUri,
        name: 'recording.m4a',
        type: 'audio/mp4',
      } as any);

      console.log('Sending audio to Flask...');
      console.log('API URL:', API_URL);

      const response = await fetch(
        `${API_URL}/transcribe`,
        {
          method: 'POST',
          body: formData,
        },
      );

      console.log('Server status:', response.status);

      const result = await response.json();

      console.log('Server response:', result);

      if (!response.ok) {
        throw new Error(
          result.error || 'Transcription failed',
        );
      }

      if (!result.text || !result.text.trim()) {
        Alert.alert(
          'No Speech Detected',
          'No clear speech was detected. Please try again.',
        );
        return;
      }

      setComplaint(previous =>
        previous.trim()
          ? `${previous.trim()} ${result.text.trim()}`
          : result.text.trim(),
      );

      Alert.alert(
        'Success',
        'Voice converted to text successfully',
      );

    } catch (error: any) {
      console.log('AUDIO PROCESSING ERROR:', error);

      Alert.alert(
        'Error',
        error.message || 'Could not process audio',
      );

    } finally {
      setIsRecording(false);
      setIsLoading(false);
    }
  };

  // Save patient
  const savePatient = async () => {
    if (!name.trim() || !complaint.trim()) {
      Alert.alert(
        'Error',
        'Patient name and complaint are required',
      );
      return;
    }

    if (
      age.trim() !== '' &&
      (!/^\d+$/.test(age) ||
        Number(age) < 0 ||
        Number(age) > 130)
    ) {
      Alert.alert(
        'Error',
        'Age must be between 0 and 130',
      );
      return;
    }

    const timestamp = Date.now();

    const patient = {
      id: timestamp.toString(),
      name: name.trim(),
      age,
      complaint: complaint.trim(),
      diagnosis,
      prescription,
      notes,
      timestamp,
    };

    try {
      await AsyncStorage.setItem(
        `record_${timestamp}`,
        JSON.stringify(patient),
      );

      Alert.alert(
        'Success',
        'Patient saved successfully',
      );

      setName('');
      setAge('');
      setComplaint('');
      setDiagnosis('');
      setPrescription('');
      setNotes('');

      navigation.navigate('Records');

    } catch (error) {
      Alert.alert(
        'Error',
        'Could not save patient',
      );
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>
        Clinic Voice Form
      </Text>

      <Text style={styles.label}>
        Patient Name *
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Enter patient name"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>
        Age
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Enter age"
        keyboardType="numeric"
        value={age}
        onChangeText={setAge}
      />

      <Text style={styles.label}>
        Chief Complaint *
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Enter chief complaint"
        value={complaint}
        onChangeText={setComplaint}
        multiline
      />

      <View style={styles.recording}>
        <Button
          title={
            isLoading
              ? 'Processing Audio...'
              : isRecording
                ? 'Stop Recording'
                : 'Start Recording'
          }
          onPress={
            isRecording
              ? stopRecording
              : startRecording
          }
          disabled={isLoading}
          color={
            isRecording
              ? '#E53935'
              : '#2196F3'
          }
        />

        {isLoading && (
          <Text style={styles.status}>
            Converting audio to text...
          </Text>
        )}

        {isRecording && (
          <Text style={styles.recordingStatus}>
            Recording... Speak clearly in Arabic.
          </Text>
        )}
      </View>

      <Text style={styles.label}>
        Diagnosis
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Enter diagnosis"
        value={diagnosis}
        onChangeText={setDiagnosis}
      />

      <Text style={styles.label}>
        Prescription
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Enter prescription"
        value={prescription}
        onChangeText={setPrescription}
      />

      <Text style={styles.label}>
        Notes
      </Text>

      <TextInput
        style={[styles.input, styles.notes]}
        placeholder="Enter notes"
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      <Button
        title="Submit"
        onPress={savePatient}
      />

      <View style={styles.space} />

      <Button
        title="View Records"
        onPress={() => navigation.navigate('Records')}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#F4F7FA',
  },

  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#174568',
    textAlign: 'center',
    marginBottom: 20,
  },

  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 7,
    color: '#174568',
  },

  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 15,
  },

  notes: {
    height: 100,
    textAlignVertical: 'top',
  },

  recording: {
    marginBottom: 20,
  },

  status: {
    textAlign: 'center',
    color: '#174568',
    marginTop: 10,
  },

  recordingStatus: {
    textAlign: 'center',
    color: '#E53935',
    marginTop: 10,
  },

  space: {
    height: 12,
  },
});

export default PatientForm;
