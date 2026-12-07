import { m } from "#lib/paraglide/messages.js";
import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";

/** Each governorate's name in the visitor's language. */
export const GOVERNORATES: Record<AddressGovernoratesEnum, () => string> = {
  ALEXANDRIA: m.checkout_governorates_ALEXANDRIA,
  ASWAN: m.checkout_governorates_ASWAN,
  ASYUT: m.checkout_governorates_ASYUT,
  BEHEIRA: m.checkout_governorates_BEHEIRA,
  BENI_SUEF: m.checkout_governorates_BENI_SUEF,
  CAIRO: m.checkout_governorates_CAIRO,
  DAKAHLIA: m.checkout_governorates_DAKAHLIA,
  DAMIETTA: m.checkout_governorates_DAMIETTA,
  FAIYUM: m.checkout_governorates_FAIYUM,
  GHARBIA: m.checkout_governorates_GHARBIA,
  GIZA: m.checkout_governorates_GIZA,
  ISMAILIA: m.checkout_governorates_ISMAILIA,
  KAFR_EL_SHEIKH: m.checkout_governorates_KAFR_EL_SHEIKH,
  LUXOR: m.checkout_governorates_LUXOR,
  MATROUH: m.checkout_governorates_MATROUH,
  MINYA: m.checkout_governorates_MINYA,
  MONUFIA: m.checkout_governorates_MONUFIA,
  NEW_VALLEY: m.checkout_governorates_NEW_VALLEY,
  NORTH_SINAI: m.checkout_governorates_NORTH_SINAI,
  PORT_SAID: m.checkout_governorates_PORT_SAID,
  QALYUBIA: m.checkout_governorates_QALYUBIA,
  QENA: m.checkout_governorates_QENA,
  RED_SEA: m.checkout_governorates_RED_SEA,
  SHARQIA: m.checkout_governorates_SHARQIA,
  SOHAG: m.checkout_governorates_SOHAG,
  SOUTH_SINAI: m.checkout_governorates_SOUTH_SINAI,
  SUEZ: m.checkout_governorates_SUEZ,
};
