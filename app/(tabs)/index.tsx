import { Text } from "react-native";
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from "react-native-vision-camera";

export default function HomeScreen() {
  const device = useCameraDevice("front");
  const { hasPermission, requestPermission } = useCameraPermission();
  if (!hasPermission) requestPermission();
  // if (!hasPermission) return <Text>No camera permission</Text>;
  if (device == null) return <Text>No camera device</Text>;
  return (
    <Camera
      style={{ width: "100%", height: "100%" }}
      device={device}
      isActive={true}
    />
  );
}
