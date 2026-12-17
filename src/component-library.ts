export const componentLibrary = {
  TextField: {
    label: 'Text field',
    description: 'Text input with a value output',
    source: `import { useEffect, useState } from "react";

type Props = {
  label: string;
  placeholder: string;
  value: string;
  onValueChange: (value: string) => void;
};

export default function TextField({
  label = "Name",
  placeholder = "Enter a name",
  value = "",
  onValueChange,
}: Props) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);

  return (
    <label className="library-field">
      <span>{label}</span>
      <input
        value={text}
        placeholder={placeholder}
        onChange={(event) => {
          setText(event.target.value);
          onValueChange?.(event.target.value);
        }}
      />
    </label>
  );
}`,
  },
  Toast: {
    label: 'Toast',
    description: 'Dismissible message with an open pin',
    source: `import { useEffect, useState } from "react";

type Props = {
  title: string;
  message: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function Toast({
  title = "Changes saved",
  message = "Your updates are ready.",
  open = true,
  onOpenChange,
}: Props) {
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => setDismissed(false), [open]);

  if (!open || dismissed) return null;

  return (
    <div className="library-toast">
      <div role="status">
        <strong>{title}</strong>
        <div>{message}</div>
      </div>
      <button type="button" aria-label="Dismiss toast" onClick={() => {
        setDismissed(true);
        onOpenChange?.(false);
      }}>×</button>
    </div>
  );
}`,
  },
  Button: {
    label: 'Button',
    description: 'Action button with a press output',
    source: `type Props = {
  label: string;
  disabled: boolean;
  onPress: (pressed: boolean) => void;
};

export default function Button({ label = "Continue", disabled = false, onPress }: Props) {
  return (
    <button className="library-button" type="button" disabled={disabled} onClick={() => onPress?.(true)}>
      {label}
    </button>
  );
}`,
  },
} as const

export type LibraryComponent = keyof typeof componentLibrary
