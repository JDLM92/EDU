import * as blob from '@vercel/blob'
import {servicioEncuesta} from '../lib/encuesta.js'
export default {fetch:servicioEncuesta(blob).consultar}
