"use client";

import { createContext, useContext, useState } from "react";

const UploadModalContext = createContext();

export function UploadModalProvider({children}){
    const [open, setOpen] = useState(false);
    const [uploadVersion, setUploadVersion] = useState(0);
    return(
        <UploadModalContext.Provider value={{open, setOpen, uploadVersion, setUploadVersion}}>
           {children}
        </UploadModalContext.Provider>
    )
}

export function useUploadModal(){
    return useContext(UploadModalContext);
}