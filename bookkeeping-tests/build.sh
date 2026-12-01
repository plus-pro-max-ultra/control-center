# usage: build.sh SRC OUT
rm -rf $2; mkdir -p $2; cp -r $1/* $2/; cp -r stub $2/stub
sed -i -E 's#https://www.gstatic.com/firebasejs/11.10.0/firebase-(app|auth|firestore).js#../stub/fb.js#' $2/js/app.js
