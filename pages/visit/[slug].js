import Chapter from '../../components/Chapter'
import {chapterProps,paths} from '../../data/chapters'
export const getStaticPaths=()=>paths('visit')
export const getStaticProps=({params})=>chapterProps('visit',params.slug)
export default Chapter
