import * as MediaLibrary from "expo-media-library";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import {
  Camera,
  runAsync,
  useCameraDevice,
  useFrameProcessor,
} from "react-native-vision-camera";
import {
  Face,
  FaceDetectionOptions,
  useFaceDetector,
} from "react-native-vision-camera-face-detector";
import { Worklets } from "react-native-worklets-core";

export default function TabTwoScreen() {
  const cameraRef = useRef<Camera>(null);
  const hasCapturedRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(true);

  const device = useCameraDevice("front");

  const faceDetectionOptions = useRef<FaceDetectionOptions>({}).current;

  const { detectFaces, stopListeners } = useFaceDetector(faceDetectionOptions);

  useEffect(() => {
    return () => {
      stopListeners();
    };
  }, []);
  useEffect(() => {
    (async () => {
      await MediaLibrary.requestPermissionsAsync();
    })();
  }, []);

  useEffect(() => {
    if (!device) return;

    (async () => {
      await Camera.requestCameraPermission();
      await Camera.requestMicrophonePermission();
    })();
  }, [device]);

  /**
   * Runs on JS thread
   */
  const onFaceDetectedJS = async (faces: Face[]) => {
    if (faces.length === 0) return;
    if (hasCapturedRef.current) return;

    hasCapturedRef.current = true;

    try {
      const photo = await cameraRef.current?.takePhoto({
        flash: "off",
      });

      if (photo?.path) {
        await MediaLibrary.saveToLibraryAsync(`file://${photo.path}`);
      }

      setCameraActive(false);
      stopListeners();
    } catch (e) {
      console.error("Capture failed", e);
    }
  };

  /**
   * Bridge from worklet → JS
   */
  const handleDetectedFaces = Worklets.createRunOnJS((faces: Face[]) => {
    onFaceDetectedJS(faces);
  });

  const frameProcessor = useFrameProcessor(
    (frame) => {
      "worklet";
      runAsync(frame, () => {
        "worklet";
        const faces = detectFaces(frame);
        handleDetectedFaces(faces);
      });
    },
    [handleDetectedFaces]
  );

  if (!device) {
    return <Text>No camera device</Text>;
  }

  return (
    <View style={{ flex: 1 }}>
      {cameraActive ? (
        <Camera
          ref={cameraRef}
          style={{ width: "100%", height: "100%" }}
          device={device}
          isActive={cameraActive}
          frameProcessor={frameProcessor}
          photo={true}
        />
      ) : (
        <Text style={{ textAlign: "center", marginTop: 40 }}>
          Camera closed after capture
        </Text>
      )}
    </View>
  );
}
