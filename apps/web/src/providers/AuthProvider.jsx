import { useState } from "react";

import { AuthContext } from "../contexts";
import { getFromLocalStorage } from "../helpers/localStorage";

const AuthProvider = ({children}) => {
    const localAuth = getFromLocalStorage('auth:cred') ?? {}
    const [auth, setAuth] = useState(localAuth);

    return(
        <AuthContext.Provider value={{auth, setAuth}}>
            {children}
        </AuthContext.Provider>
    )
}

export default AuthProvider;