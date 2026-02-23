declare module "@react-native-picker/picker" {
  import { ComponentType } from "react";
  import { ViewStyle, TextStyle } from "react-native";

  export interface PickerItemProps {
    label: string;
    value: any;
    color?: string;
    testID?: string;
    accessibilityLabel?: string;
    enabled?: boolean;
  }

  export class PickerItem extends React.Component<PickerItemProps> {}

  export interface PickerProps {
    style?: ViewStyle;
    selectedValue?: any;
    onValueChange?: (itemValue: any, itemIndex: number) => void;
    prompt?: string;
    enabled?: boolean;
    mode?: "dialog" | "dropdown";
    itemStyle?: TextStyle;
    testID?: string;
    accessibilityLabel?: string;
    dropdownIconColor?: string;
    dropdownIconRippleColor?: string;
  }

  export const Picker: ComponentType<PickerProps> & { Item: typeof PickerItem };
  export default Picker;
}
