import { previewModules } from './preview-modules'

export const componentLibrary = {
  TextField: {
    label: 'Text field',
    description: 'shadcn Input · string output',
    source: `import { useEffect, useState } from "react";
import { Input } from "${previewModules.input}";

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
      <Input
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
    description: 'shadcn Button · press output',
    source: `import { Button as ShadcnButton } from "${previewModules.button}";

type Props = {
  label: string;
  disabled: boolean;
  onPress: (pressed: boolean) => void;
};

export default function Button({ label = "Continue", disabled = false, onPress }: Props) {
  return (
    <ShadcnButton type="button" disabled={disabled} onClick={() => onPress?.(true)}>
      {label}
    </ShadcnButton>
  );
}`,
  },
  DropdownMenu: {
    label: 'Dropdown menu',
    description: 'shadcn Dropdown Menu · selection output',
    source: `import { useEffect, useState } from "react";
import { Button } from "${previewModules.button}";
import {
  DropdownMenu as Menu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "${previewModules.dropdownMenu}";

type Props = {
  label: string;
  firstOption: string;
  secondOption: string;
  value: string;
  onValueChange: (value: string) => void;
};

export default function DropdownMenu({
  label = "Choose an option",
  firstOption = "Option A",
  secondOption = "Option B",
  value = "",
  onValueChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(value);
  useEffect(() => setSelected(value), [value]);

  return (
    <div className={open ? "shadcn-menu-preview is-open" : "shadcn-menu-preview"}>
      <Menu modal={false} open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline">{selected || label}</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup value={selected} onValueChange={(next) => {
            setSelected(next);
            onValueChange?.(next);
          }}>
            <DropdownMenuRadioItem value={firstOption}>{firstOption}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value={secondOption}>{secondOption}</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </Menu>
    </div>
  );
}`,
  },
  Sonner: {
    label: 'Sonner',
    description: 'shadcn Sonner · toast trigger and dismiss',
    source: `import { useEffect, useId, useState } from "react";
import { Button } from "${previewModules.button}";
import { Toaster, toast } from "${previewModules.sonner}";

type Props = {
  title: string;
  message: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function Sonner({
  title = "Changes saved",
  message = "Your updates are ready.",
  open = false,
  onOpenChange,
}: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  function notify() {
    setVisible(true);
    const close = () => {
      setVisible(false);
      onOpenChange?.(false);
    };
    toast(title, { id, description: message, onDismiss: close, onAutoClose: close });
  }

  useEffect(() => {
    if (open) notify();
    else {
      toast.dismiss(id);
      setVisible(false);
    }
  }, [open]);

  return (
    <div className={visible ? "shadcn-sonner-preview is-open" : "shadcn-sonner-preview"}>
      <Button type="button" variant="outline" onClick={notify}>Show notification</Button>
      <Toaster position="bottom-center" offset={8} mobileOffset={8} />
    </div>
  );
}`,
  },
  Switch: {
    label: 'Switch',
    description: 'shadcn Switch · boolean output',
    source: `import { useEffect, useState } from "react";
import { Switch as ShadcnSwitch } from "${previewModules.switch}";

type Props = {
  label: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export default function Switch({
  label = "Enable notifications",
  checked = false,
  disabled = false,
  onCheckedChange,
}: Props) {
  const [enabled, setEnabled] = useState(checked);
  useEffect(() => setEnabled(checked), [checked]);

  return (
    <label className="shadcn-control-label">
      <ShadcnSwitch checked={enabled} disabled={disabled} onCheckedChange={(next) => {
        setEnabled(next);
        onCheckedChange?.(next);
      }} />
      {label}
    </label>
  );
}`,
  },
  Checkbox: {
    label: 'Checkbox',
    description: 'shadcn Checkbox · boolean output',
    source: `import { useEffect, useState } from "react";
import { Checkbox as ShadcnCheckbox } from "${previewModules.checkbox}";

type Props = {
  label: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export default function Checkbox({
  label = "Accept terms",
  checked = false,
  disabled = false,
  onCheckedChange,
}: Props) {
  const [selected, setSelected] = useState(checked);
  useEffect(() => setSelected(checked), [checked]);

  return (
    <label className="shadcn-control-label">
      <ShadcnCheckbox checked={selected} disabled={disabled} onCheckedChange={(next) => {
        setSelected(next === true);
        onCheckedChange?.(next === true);
      }} />
      {label}
    </label>
  );
}`,
  },
} as const

export type LibraryComponent = keyof typeof componentLibrary
