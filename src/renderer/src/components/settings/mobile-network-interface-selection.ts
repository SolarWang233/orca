import { isTailnetIPv4Address } from '../../../../shared/tailnet-address'

export type MobileNetworkInterface = {
  name: string
  address: string
}

const CUSTOM_ADDRESS_SENTINEL = '__custom__'

export function selectRefreshedNetworkAddress(
  currentAddress: string | undefined,
  interfaces: readonly MobileNetworkInterface[]
): string | undefined {
  if (interfaces.length === 0) {
    return undefined
  }
  if (currentAddress) {
    // Always preserve addresses not in the interface list — either a custom address
    // the user typed, or the sentinel value marking custom-input mode
    if (!interfaces.some((iface) => iface.address === currentAddress)) {
      return currentAddress
    }
    // Still in the list — keep it
    return currentAddress
  }
  return (
    interfaces.find((iface) => isTailnetIPv4Address(iface.address))?.address ??
    interfaces[0]!.address
  )
}

export { CUSTOM_ADDRESS_SENTINEL }
