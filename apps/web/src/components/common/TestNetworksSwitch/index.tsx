import type { ChangeEvent, ReactElement } from 'react'
import { FormControlLabel, Switch } from '@mui/material'
import { useAppDispatch } from '@/store'
import { setShowTestNetworks } from '@/store/settingsSlice'
import { useShowTestNetworks } from '@/hooks/useVisibleChains'

export const TEST_NETWORKS_LABEL = 'Show test networks'

/** The one "Show test networks" switch (saved in this browser, off by default). See hooks/useVisibleChains. */
const TestNetworksSwitch = ({ dense = false }: { dense?: boolean }): ReactElement => {
  const dispatch = useAppDispatch()
  const checked = useShowTestNetworks()
  const onChange = (_: ChangeEvent<HTMLInputElement>, on: boolean) => {
    dispatch(setShowTestNetworks(on))
  }
  return (
    <FormControlLabel
      data-testid="show-test-networks"
      control={<Switch size={dense ? 'small' : 'medium'} checked={checked} onChange={onChange} />}
      label={TEST_NETWORKS_LABEL}
      // inside a menu: a click on the switch must not pick a menu item or close the list
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      sx={dense ? { mx: 1, my: 0.5, minHeight: 44, '& .MuiFormControlLabel-label': { fontSize: 14 } } : undefined}
    />
  )
}

export default TestNetworksSwitch
