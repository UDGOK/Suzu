import Directory from '../components/Directory'
import {directoryProps} from '../data/chapters'
export const getStaticProps=()=>directoryProps('questions')
export default Directory
