import tailwind from '@tailwindcss/vite'
import {viteSingleFile} from 'vite-plugin-singlefile'
export default {root:'client',plugins:[tailwind(),viteSingleFile()],server:{proxy:{'/account':'http://127.0.0.1:48126','/coach':'http://127.0.0.1:48126','/listen':'http://127.0.0.1:48126','/teach':'http://127.0.0.1:48126','/quiz':'http://127.0.0.1:48126','/status':'http://127.0.0.1:48126','/courses':'http://127.0.0.1:48126'}}}
