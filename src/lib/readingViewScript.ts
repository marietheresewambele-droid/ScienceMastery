export const READING_VIEW_KEY = "brainsoma_reading_view_v1";
export const READING_ATTRIBUTE = "data-dyslexia-view";

/** Runs in <head> before the first paint, so the page never flashes in the standard view first. */
export const READING_VIEW_SCRIPT = `try{if(localStorage.getItem("${READING_VIEW_KEY}")==="on")document.documentElement.setAttribute("${READING_ATTRIBUTE}","on")}catch(e){}`;
