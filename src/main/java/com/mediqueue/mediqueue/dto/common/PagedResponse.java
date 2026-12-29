package com.mediqueue.mediqueue.dto.common;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;

public record PagedResponse<T>(
		List<T> content,
		int page,
		int size,
		long totalElements,
		int totalPages,
		boolean last
) {
	public static final int DEFAULT_PAGE_SIZE = 20;
	public static final int MAX_PAGE_SIZE = 100;

	public static Pageable safePageable(int page, int size) {
		int safePage = Math.max(0, page);
		int safeSize = size <= 0 ? DEFAULT_PAGE_SIZE : Math.min(size, MAX_PAGE_SIZE);
		return PageRequest.of(safePage, safeSize);
	}

	public static <T> PagedResponse<T> from(Page<T> pageData) {
		return new PagedResponse<>(
				pageData.getContent(),
				pageData.getNumber(),
				pageData.getSize(),
				pageData.getTotalElements(),
				pageData.getTotalPages(),
				pageData.isLast()
		);
	}
}
