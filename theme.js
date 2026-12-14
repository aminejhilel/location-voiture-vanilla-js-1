// mode nuit / jour : le choix est gardé dans le navigateur
let theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
try {
    theme = localStorage.getItem("location-isi3-theme") || theme;
} catch (erreur) {}
document.documentElement.dataset.theme = theme;

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("bouton-theme").addEventListener("click", () => {
        theme = theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = theme;
        try {
            localStorage.setItem("location-isi3-theme", theme);
        } catch (erreur) {}
    });
});
