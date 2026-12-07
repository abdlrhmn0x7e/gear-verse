/// <reference types="unplugin-icons/types/svelte5" />
import type { Component } from "svelte";
import type { SVGAttributes } from "svelte/elements";
import IconAccessPoint from "~icons/tabler/access-point";
import IconBriefcase from "~icons/tabler/briefcase";
import IconDeviceComputerCamera from "~icons/tabler/device-computer-camera";
import IconDeviceDesktop from "~icons/tabler/device-desktop";
import IconDeviceGamepad from "~icons/tabler/device-gamepad";
import IconDeviceLaptop from "~icons/tabler/device-laptop";
import IconDeviceSdCard from "~icons/tabler/device-sd-card";
import IconDeviceSpeaker from "~icons/tabler/device-speaker";
import IconHeadphones from "~icons/tabler/headphones";
import IconKeyboard from "~icons/tabler/keyboard";
import IconMicrophone from "~icons/tabler/microphone";
import IconMouse from "~icons/tabler/mouse";
import IconPlug from "~icons/tabler/plug";
import IconRecharging from "~icons/tabler/recharging";
import IconUsb from "~icons/tabler/usb";
import type { CategoryIconEnum } from "./schemas/entities/category";

export type Icon = Component<SVGAttributes<SVGSVGElement>>;

export const iconsMap = new Map<CategoryIconEnum, Icon>([
  ["KEYBOARDS", IconKeyboard],
  ["MICE", IconMouse],
  ["MONITORS", IconDeviceDesktop],
  ["SPEAKERS", IconDeviceSpeaker],
  ["HEADSETS", IconHeadphones],
  ["CONTROLLERS", IconDeviceGamepad],
  ["WIRED", IconPlug],
  ["WIRELESS", IconAccessPoint],
  ["MICROPHONES", IconMicrophone],
  ["STORAGE", IconDeviceSdCard],
  ["LAPTOPS", IconDeviceLaptop],
  ["CHARGERS", IconRecharging],
  ["BAGS", IconBriefcase],
  ["CABLES", IconUsb],
  ["WEBCAMS", IconDeviceComputerCamera],
]);
