import React from 'react'

// Keep the original ski portrait intact. Trace the silhouette in source pixels,
// then mirror the whole group so Kate faces into the copy.
export function Portrait() {
  return (
    <div className="portrait" aria-hidden="true">
      <svg className="cutout" viewBox="0 0 896 961" preserveAspectRatio="xMaxYMax meet">
        <defs>
          <path
            id="outline"
            fillRule="evenodd"
            clipRule="evenodd"
            d="
        M0 690 Q21 677 67 678 L98 661 Q115 623 135 588 Q155 539 198 531 L209 528
        Q188 521 189 499 Q175 515 187 528 Q163 523 182 482 Q190 451 205 424
        C199 397 209 361 226 344 Q207 354 201 371 Q201 352 226 329 L211 334 Q218 320 246 303
        L247 263 Q245 245 253 223 Q246 200 263 163 Q292 82 383 59
        Q441 12 509 30 Q534 34 550 45 Q632 101 621 199 Q620 214 611 232 Q606 241 594 242
        Q589 287 573 318 Q577 333 587 353 C606 384 600 414 589 441 Q587 470 573 494
        L580 461 Q565 496 606 524 Q624 538 618 555 Q612 529 580 521
        Q617 550 602 572 C595 610 580 634 611 654 Q650 678 652 718 L656 714 L686 716
        L689 699 Q667 669 680 625 L704 548 L704 519 Q685 502 706 493 Q719 485 740 492
        Q746 470 778 477 Q800 481 787 501 L794 522 L784 544 L784 552 L798 570 L789 599
        Q798 621 784 622 L772 624 L771 635 Q802 637 814 672 Q826 676 834 704
        Q844 710 843 742 L846 755 L835 780 Q829 793 806 791 L784 797 L801 961
        L775 961 L762 806 L754 806 L764 961 L744 961 L730 817 L715 827 L696 827
        Q660 858 628 855 L601 865 C595 910 591 936 567 945 Q599 924 590 854 Q581 912 571 918 L561 874 Q556 906 543 927 L555 961
        H236 L250 927 Q246 903 252 866 L225 806 L204 851 Q171 928 134 961 H0Z
        M688 695 Q694 680 719 666 L718 656 Q700 653 709 637 L709 600 Q678 673 688 695 Z
        M743 539 L746 541 L744 569 Z M771 598 L781 601 L781 593Z"
          />
          <clipPath id="cut">
            <use href="#outline" />
          </clipPath>
        </defs>
        <g transform="translate(896,0) scale(-1,1)">
          <use
            className="rim"
            href="#outline"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          />
          <image width="896" height="1120" href="/slopes.webp" clipPath="url(#cut)" />
        </g>
      </svg>
    </div>
  )
}

export function Signature() {
  return (
    <a href="#kate" className="signature" aria-label="Meet Kate Francis">
      <span>Kate Francis</span>
      <svg
        viewBox="0 0 96 56"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          pathLength="1"
          d="M88 3 C86 31 58 41 47 33 C30 21 57 12 59 28 C62 50 24 54 5 43 M20 39 Q8 40 4 43 L13 54"
        />
      </svg>
    </a>
  )
}
