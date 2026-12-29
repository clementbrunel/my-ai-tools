import SceneFrame, { type SceneProps } from '../components/SceneFrame'
import Television from './cbl-media-droid/Television'
import './CblMediaDroidScene.css'

/** CBL Media Droid: TV with a working remote (cbl-media-droid/) next to the copy. */
export default function CblMediaDroidScene(props: SceneProps) {
  return <SceneFrame {...props} art={() => <Television lang={props.lang} />} />
}
