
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
  Modal,
  TouchableOpacity,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import Sound from 'react-native-nitro-sound';

const API_URL = 'http://10.0.2.2:5055';

interface PatientFields {
  patient_name: string;
  age: string;
  chief_complaint: string;
  diagnosis: string;
  prescription: string;
  notes: string;
}

function PatientForm({navigation}: any) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [complaint, setComplaint] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState('');
  const [notes, setNotes] = useState('');

  const [transcript, setTranscript] = useState('');
  const [parsedData, setParsedData] = useState<PatientFields | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isParsing, setIsParsing] = useState(false);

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

  const startRecording = async () => {
    try {
      const permission = await requestMicrophonePermission();

      if (!permission) {
        Alert.alert('Permission denied', 'Microphone permission is required');
        return;
      }

      await Sound.startRecorder();
      setIsRecording(true);

      console.log('Recording started successfully');
    } catch (error: any) {
      console.log('START RECORDING ERROR:', error);
      Alert.alert('Recording Error', error.message || 'Could not start recording');
    }
  };

  const stopRecording = async () => {
    if (!isRecording) {
      return;
    }

    try {
      setIsLoading(true);

      const audioPath = await Sound.stopRecorder();

      setIsRecording(false);
      Sound.removeRecordBackListener();

      if (!audioPath || audioPath === 'recorder already stopped') {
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

      const response = await fetch(`${API_URL}/transcribe`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Transcription failed');
      }

      // Server returns transcript, not text.
      if (!result.transcript || !result.transcript.trim()) {
        throw new Error('No speech was detected');
      }

      setTranscript(result.transcript.trim());

      Alert.alert(
        'Success',
        'Voice converted to text. Press Parse & Fill to extract patient information.',
      );
    } catch (error: any) {
      console.log('AUDIO PROCESSING ERROR:', error);
      Alert.alert('Error', error.message || 'Could not process audio');
    } finally {
      setIsRecording(false);
      setIsLoading(false);
    }
  };

  const parseTranscript = async () => {
    if (!transcript.trim()) {
      Alert.alert('Error', 'Please record or enter a transcript first.');
      return;
    }

    try {
      setIsParsing(true);

      const response = await fetch(`${API_URL}/parse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transcript: transcript.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Could not extract patient information');
      }

      setParsedData({
        patient_name: result.patient_name || '',
        age: String(result.age || ''),
        chief_complaint: result.chief_complaint || '',
        diagnosis: result.diagnosis || '',
        prescription: result.prescription || '',
        notes: result.notes || transcript,
      });

      setShowModal(true);
    } catch (error: any) {
      console.log('PARSE ERROR:', error);
      Alert.alert('Parsing Error', error.message || 'Could not parse transcript');
    } finally {
      setIsParsing(false);
    }
  };

  const applyParsedData = () => {
    if (!parsedData) {
      return;
    }

    setName(parsedData.patient_name);
    setAge(parsedData.age);
    setComplaint(parsedData.chief_complaint);
    setDiagnosis(parsedData.diagnosis);
    setPrescription(parsedData.prescription);
    setNotes(parsedData.notes);

    setShowModal(false);

    Alert.alert(
      'Success',
      'Patient information has been filled. Please review before saving.',
    );
  };

  const savePatient = async () => {
    if (!name.trim() || !complaint.trim()) {
      Alert.alert('Error', 'Patient name and complaint are required');
      return;
    }

    if (
      age.trim() !== '' &&
      (!/^\d+$/.test(age) || Number(age) < 0 || Number(age) > 130)
    ) {
      Alert.alert('Error', 'Age must be between 0 and 130');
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

      Alert.alert('Success', 'Patient saved successfully');

      setName('');
      setAge('');
      setComplaint('');
      setDiagnosis('');
      setPrescription('');
      setNotes('');
      setTranscript('');
      setParsedData(null);

      navigation.navigate('Records');
    } catch (error) {
      Alert.alert('Error', 'Could not save patient');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Clinic Voice Form</Text>

      <Text style={styles.label}>Patient Name *</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter patient name"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Age</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter age"
        keyboardType="numeric"
        value={age}
        onChangeText={setAge}
      />

      <Text style={styles.label}>Chief Complaint *</Text>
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
          onPress={isRecording ? stopRecording : startRecording}
          disabled={isLoading}
          color={isRecording ? '#E53935' : '#2196F3'}
        />

        {isRecording && (
          <Text style={styles.recordingStatus}>
            Recording... Speak clearly in Arabic.
          </Text>
        )}

        {isLoading && (
          <Text style={styles.status}>Converting audio to text...</Text>
        )}
      </View>

      <Text style={styles.label}>Voice Transcript</Text>
      <TextInput
        style={[styles.input, styles.transcript]}
        placeholder="Transcribed text will appear here..."
        value={transcript}
        onChangeText={setTranscript}
        multiline
      />

      <View style={styles.parseButton}>
        <Button
          title={isParsing ? 'Extracting Information...' : 'Parse & Fill'}
          onPress={parseTranscript}
          disabled={isParsing || isLoading || isRecording}
          color="#174568"
        />
      </View>

      <Text style={styles.label}>Diagnosis</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter diagnosis"
        value={diagnosis}
        onChangeText={setDiagnosis}
      />

      <Text style={styles.label}>Prescription</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter prescription"
        value={prescription}
        onChangeText={setPrescription}
      />

      <Text style={styles.label}>Notes</Text>
      <TextInput
        style={[styles.input, styles.notes]}
        placeholder="Enter notes"
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      <Button title="Submit" onPress={savePatient} />

      <View style={styles.space} />

      <Button
        title="View Records"
        onPress={() => navigation.navigate('Records')}
      />

      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Review Patient Information
            </Text>

            {parsedData && (
              <ScrollView style={styles.modalScroll}>
                <Text style={styles.modalLabel}>Patient Name</Text>
                <Text style={styles.modalValue}>
                  {parsedData.patient_name || 'Not found'}
                </Text>

                <Text style={styles.modalLabel}>Age</Text>
                <Text style={styles.modalValue}>
                  {parsedData.age || 'Not provided'}
                </Text>

                <Text style={styles.modalLabel}>Chief Complaint</Text>
                <Text style={styles.modalValue}>
                  {parsedData.chief_complaint || 'Not found'}
                </Text>

                <Text style={styles.modalLabel}>Diagnosis</Text>
                <Text style={styles.modalValue}>
                  {parsedData.diagnosis || 'Not found'}
                </Text>

                <Text style={styles.modalLabel}>Prescription</Text>
                <Text style={styles.modalValue}>
                  {parsedData.prescription || 'Not found'}
                </Text>

                <Text style={styles.modalLabel}>Notes</Text>
                <Text style={styles.modalValue}>
                  {parsedData.notes || 'No notes'}
                </Text>
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.applyButton}
              onPress={applyParsedData}
            >
              <Text style={styles.buttonText}>Confirm & Fill Form</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowModal(false)}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  transcript: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  notes: {
    height: 100,
    textAlignVertical: 'top',
  },
  recording: {
    marginBottom: 20,
  },
  parseButton: {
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
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#174568',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalScroll: {
    marginBottom: 15,
  },
  modalLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#174568',
    marginTop: 10,
  },
  modalValue: {
    fontSize: 15,
    color: '#333333',
    marginTop: 5,
  },
  applyButton: {
    backgroundColor: '#2196F3',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  cancelButton: {
    backgroundColor: '#777777',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default PatientForm;

