import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { StoredDocument } from "./localStore";
(pdfjs as any).GlobalWorkerOptions.workerSrc=workerUrl;
export async function extractPdf(file:File,onProgress?:(n:number)=>void):Promise<{pages:NonNullable<StoredDocument["pages"]>;total:number}>{
 const doc=await (pdfjs as any).getDocument({data:await file.arrayBuffer()}).promise;const pages=[];
 for(let p=1;p<=doc.numPages;p++){const page=await doc.getPage(p);const content=await page.getTextContent();const text=(content.items as {str?:string}[]).map(x=>x.str??"").join(" ").replace(/\s+/g," ").trim();pages.push({page:p,text});onProgress?.(Math.round(p/doc.numPages*100));}
 return {pages,total:doc.numPages};
}
