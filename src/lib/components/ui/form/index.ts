import * as FormPrimitive from "formsnap";
import Button from "./form-button.svelte";
import Description from "./form-description.svelte";
import FieldErrors from "./form-field-errors.svelte";
import Field from "./form-field.svelte";
import Label from "./form-label.svelte";

const Control = FormPrimitive.Control;

export {
  Field,
  Control,
  Label,
  Description,
  FieldErrors,
  Button,
  //
  Field as FormField,
  Control as FormControl,
  Label as FormLabel,
  Description as FormDescription,
  FieldErrors as FormFieldErrors,
  Button as FormButton,
};
