// One entry point for the interface libraries, so each has a single job:
// HeroUI for actions, Mantine for dialogs, forms and navigation,
// Midone for surfaces and people, Tremor for charts.
import type { ComponentProps, ReactNode } from "react";
import { Button, Chip, ToggleButton } from "@heroui/react";
import { createTheme, MantineProvider, Modal } from "@mantine/core";
export {
  Alert,
  Checkbox,
  NativeSelect,
  NavLink,
  Notification,
  PasswordInput,
  Switch,
  Textarea,
  TextInput,
  UnstyledButton as Row,
} from "@mantine/core";
export { Avatar } from "./components/midone/avatar";
export { Badge } from "./components/midone/badge";
export { Box } from "./components/midone/box";
export { Timeline } from "./components/midone/timeline";
export { BarList } from "./components/tremor/BarList";
export { ProgressCircle } from "./components/tremor/ProgressCircle";

const theme = createTheme({
  fontFamily: '"Manrope Variable", sans-serif',
  primaryColor: "cobalt",
  primaryShade: 6,
  defaultRadius: 9,
  colors: {
    cobalt: [
      "#edf0ff",
      "#dbe0ff",
      "#b7c0fb",
      "#8f9cf5",
      "#6c7cef",
      "#4c60e8",
      "#324add",
      "#2036c2",
      "#1c2f9f",
      "#17267c",
    ],
  },
});
export const Interface = ({ children }: { children: ReactNode }) => (
  <MantineProvider theme={theme} forceColorScheme="light">
    {children}
  </MantineProvider>
);

type Action = Omit<
  ComponentProps<typeof Button>,
  "onPress" | "isDisabled" | "variant" | "className"
> & { className?: string; disabled?: boolean; onClick?: () => void };
const variants = {
  primary: "primary",
  secondary: "outline",
  danger: "danger",
  text: "ghost",
  icon: "outline",
} as const;
export function Btn({ className = "", disabled, onClick, ...rest }: Action) {
  const kind = className.split(" ")[0] as keyof typeof variants;
  return (
    <Button
      // HeroUI defaults to "button"; keep the native default inside forms.
      type={onClick ? "button" : "submit"}
      {...rest}
      className={className}
      variant={variants[kind] ?? "ghost"}
      isDisabled={disabled}
      onPress={onClick}
    />
  );
}
export function Toggle({
  pressed,
  onClick,
  ...rest
}: Omit<ComponentProps<typeof ToggleButton>, "isSelected" | "onChange"> & {
  pressed: boolean;
  onClick: () => void;
}) {
  return <ToggleButton {...rest} isSelected={pressed} onChange={onClick} />;
}
export function Tag({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <Chip size="sm" variant="soft" className={className}>
      <Chip.Label>{children}</Chip.Label>
    </Chip>
  );
}
export function Sheet({
  title,
  opened,
  close,
  children,
}: {
  title: string;
  opened: boolean;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <Modal
      opened={opened}
      onClose={close}
      title={title}
      centered
      size={485}
      radius={20}
      padding={26}
      transitionProps={{ duration: 0 }}
      overlayProps={{ backgroundOpacity: 0.4, blur: 5 }}
      closeButtonProps={{ "aria-label": "Close" }}
      classNames={{ content: "sheet", title: "sheetTitle", body: "sheetBody" }}
    >
      {children}
    </Modal>
  );
}
